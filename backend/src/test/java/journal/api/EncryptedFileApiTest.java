package journal.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.nio.file.Files;
import java.nio.file.Path;
import journal.TestImages;
import journal.TestcontainersConfiguration;
import journal.function.PatientAdministration;
import journal.model.Language;
import journal.model.organisation.Clinic;
import journal.model.organisation.Patient;
import journal.repository.ClinicRepository;
import journal.repository.PatientRepository;
import journal.repository.UserRepository;
import journal.security.FieldEncryptor;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

/** Serving stored files through the API while encryption is enabled. */
@SpringBootTest(
		properties = {
			"journal.security.encryption.enabled=true",
			"journal.security.encryption.key=MDEyMzQ1Njc4OWFiY2RlZjAxMjM0NTY3ODlhYmNkZWY=",
		})
@AutoConfigureMockMvc
@ActiveProfiles("dev")
@Import(TestcontainersConfiguration.class)
@Transactional
class EncryptedFileApiTest {

	@Autowired
	private MockMvc mvc;

	@Autowired
	private PatientAdministration patientAdministration;

	@Autowired
	private ClinicRepository clinics;

	@Autowired
	private PatientRepository patients;

	@Autowired
	private UserRepository users;

	@Value("${journal.storage-dir}")
	private Path storageDir;

	// ---------------------------------------------------------------------------
	// Tests
	// ---------------------------------------------------------------------------

	/**
	 * Purpose: An image uploaded while encryption is enabled must still be shown in the app, so the API
	 * has to decrypt it. Sending the bytes from the disk as they are gives a broken image.
	 *
	 * <p>A consent signature is stored for a new patient in the logged-in user's clinic. The file on
	 * disk must start with the encryption header, while {@code GET /api/files/{path}} must return the
	 * original PNG bytes as {@code image/png}.
	 */
	@Test
	void encryptedImageIsServedDecrypted() throws Exception {
		Clinic clinic = clinics.findById(1L).orElseThrow();
		Patient patient = patientAdministration.createPatient(clinic, "Freja", "Madsen", "20112233", null);
		byte[] png = TestImages.png();
		patientAdministration.registerConsent(patient, png, Language.DA, "Samtykkeerklæring", null);
		patients.flush();
		String path = patient.getConsentSignature().path();

		assertThat(Files.readAllBytes(storageDir.resolve(path))).startsWith(FieldEncryptor.FILE_MAGIC);
		mvc.perform(get("/api/files/" + path).session(TestSessions.clinicAdmin(users)))
				.andExpect(status().isOk())
				.andExpect(content().contentType(MediaType.IMAGE_PNG))
				.andExpect(content().bytes(png));
	}

	/**
	 * Purpose: Images stored before encryption was enabled must still be shown afterwards, so a clinic
	 * can turn encryption on without losing its existing photos.
	 *
	 * <p>The close-up comes from the dev seed and is stored as a plain JPEG. It must be returned
	 * unchanged.
	 */
	@Test
	void imageStoredBeforeEncryptionIsServedUnchanged() throws Exception {
		String path = "closeups/301-1.jpg";

		mvc.perform(get("/api/files/" + path).session(TestSessions.clinicAdmin(users)))
				.andExpect(status().isOk())
				.andExpect(content().contentType(MediaType.IMAGE_JPEG))
				.andExpect(content().bytes(Files.readAllBytes(storageDir.resolve(path))));
	}
}
