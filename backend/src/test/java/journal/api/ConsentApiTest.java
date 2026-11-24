package journal.api;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.nio.charset.StandardCharsets;
import java.nio.file.Path;
import java.time.LocalDate;
import journal.TestcontainersConfiguration;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

/**
 * Tests {@code POST /api/patients/{patientId}/consent} and serving the stored signature via {@code
 * GET /api/files/{path}}. Uses a temporary storage directory so tests never touch {@code
 * dev-storage}.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("dev")
@Import(TestcontainersConfiguration.class)
@Transactional
class ConsentApiTest {

	@TempDir
	static Path storageDir;

	@DynamicPropertySource
	static void storageProperties(DynamicPropertyRegistry registry) {
		registry.add("journal.storage-dir", () -> storageDir.toString());
	}

	@Autowired
	private MockMvc mvc;

	@Autowired
	private JdbcTemplate jdbc;

	private long insertPendingPatient() {
		return jdbc.queryForObject("""
				INSERT INTO patient (clinic_id, state, created_date, first_name, last_name, phone)
				VALUES (1, 'PENDING', current_date, 'Anna', 'Andersen', '12 34 56 78')
				RETURNING id
				""", Long.class);
	}

	@Test
	void registersConsentWithPngSignatureAndServesStoredFile() throws Exception {
		long patientId = insertPendingPatient();
		byte[] pngBytes = new byte[] {(byte) 0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a};
		MockMultipartFile signature =
				new MockMultipartFile("signature", "signature.png", MediaType.IMAGE_PNG_VALUE, pngBytes);

		mvc.perform(multipart("/api/patients/" + patientId + "/consent")
						.file(signature)
						.param("language", "da"))
				.andExpect(status().isNoContent());

		String expectedPath = "consents/" + patientId + ".png";
		mvc.perform(get("/api/patients/" + patientId + "/overview"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.patient.state").value("active"))
				.andExpect(
						jsonPath("$.patient.consentDate").value(LocalDate.now().toString()))
				.andExpect(jsonPath("$.patient.consentLanguage").value("da"))
				.andExpect(jsonPath("$.patient.consentSignature").value(expectedPath));

		mvc.perform(get("/api/files/" + expectedPath))
				.andExpect(status().isOk())
				.andExpect(content().contentType(MediaType.IMAGE_PNG))
				.andExpect(content().bytes(pngBytes));
	}

	@Test
	void registersConsentWithSvgSignatureAndOptionalPatientData() throws Exception {
		long patientId = insertPendingPatient();
		byte[] svgBytes = "<svg xmlns=\"http://www.w3.org/2000/svg\"></svg>".getBytes(StandardCharsets.UTF_8);
		MockMultipartFile signature = new MockMultipartFile("signature", "signature.svg", "image/svg+xml", svgBytes);
		MockMultipartFile data = new MockMultipartFile(
				"data", "", MediaType.APPLICATION_JSON_VALUE, """
				{
					"person": {
						"firstName": "Anna",
						"lastName": "Andersen",
						"phone": "12 34 56 78",
						"email": "anna@example.dk",
						"address": "Strandvej 4",
						"dateOfBirth": "1955-03-10"
					},
					"occupation": "Lærer",
					"naturalRemedies": "",
					"other": ""
				}
				""".getBytes(StandardCharsets.UTF_8));

		mvc.perform(multipart("/api/patients/" + patientId + "/consent")
						.file(signature)
						.file(data)
						.param("language", "en"))
				.andExpect(status().isNoContent());

		String expectedPath = "consents/" + patientId + ".svg";
		mvc.perform(get("/api/patients/" + patientId + "/overview"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.patient.state").value("active"))
				.andExpect(jsonPath("$.patient.consentLanguage").value("en"))
				.andExpect(jsonPath("$.patient.consentSignature").value(expectedPath))
				.andExpect(jsonPath("$.patient.email").value("anna@example.dk"))
				.andExpect(jsonPath("$.patient.occupation").value("Lærer"));

		mvc.perform(get("/api/files/" + expectedPath))
				.andExpect(status().isOk())
				.andExpect(content().bytes(svgBytes));
	}

	@Test
	void alreadyActivePatientReturnsConflict() throws Exception {
		MockMultipartFile signature =
				new MockMultipartFile("signature", "signature.png", MediaType.IMAGE_PNG_VALUE, new byte[] {1, 2, 3});

		mvc.perform(multipart("/api/patients/1/consent").file(signature).param("language", "da"))
				.andExpect(status().isConflict());
	}

	@Test
	void unknownPatientReturnsNotFound() throws Exception {
		MockMultipartFile signature =
				new MockMultipartFile("signature", "signature.png", MediaType.IMAGE_PNG_VALUE, new byte[] {1, 2, 3});

		mvc.perform(multipart("/api/patients/999/consent").file(signature).param("language", "da"))
				.andExpect(status().isNotFound());
	}

	@Test
	void rejectsUnsupportedLanguageOrSignatureFormat() throws Exception {
		long patientId = insertPendingPatient();
		MockMultipartFile validSignature =
				new MockMultipartFile("signature", "signature.png", MediaType.IMAGE_PNG_VALUE, new byte[] {1, 2, 3});

		mvc.perform(multipart("/api/patients/" + patientId + "/consent")
						.file(validSignature)
						.param("language", "fr"))
				.andExpect(status().isBadRequest());

		MockMultipartFile textFile = new MockMultipartFile(
				"signature", "note.txt", MediaType.TEXT_PLAIN_VALUE, "hello".getBytes(StandardCharsets.UTF_8));
		mvc.perform(multipart("/api/patients/" + patientId + "/consent")
						.file(textFile)
						.param("language", "da"))
				.andExpect(status().isBadRequest());

		MockMultipartFile emptyFile =
				new MockMultipartFile("signature", "empty.png", MediaType.IMAGE_PNG_VALUE, new byte[0]);
		mvc.perform(multipart("/api/patients/" + patientId + "/consent")
						.file(emptyFile)
						.param("language", "da"))
				.andExpect(status().isBadRequest());
	}
}
