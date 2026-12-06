package journal.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import jakarta.persistence.EntityManager;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDate;
import journal.TestImages;
import journal.TestcontainersConfiguration;
import journal.model.Language;
import journal.model.organisation.Patient;
import journal.repository.ClinicRepository;
import journal.repository.PatientRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.transaction.annotation.Transactional;

/**
 * Registers and withdraws consent through MockMvc against the dev seed in a real Postgres. Each test
 * is rolled back, and a signature saved during the test is deleted again with the rollback.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("dev")
@Import(TestcontainersConfiguration.class)
@Transactional
class ConsentApiTest {

	/** The JSON the create-patient screen sends with the signature, with the optional fields empty. */
	private static final String CONSENT = """
			{
			"language": "en",
			"data": {
				"person": {"firstName": "Anna", "lastName": "Testesen", "phone": "12345678",
						"email": "", "address": "", "dateOfBirth": ""},
				"occupation": "", "naturalRemedies": "", "other": ""
			}
			}
			""";

	@Autowired
	private MockMvc mvc;

	@Autowired
	private PatientRepository patients;

	@Autowired
	private ClinicRepository clinics;

	@Autowired
	private EntityManager em;

	@Value("${journal.storage-dir}")
	private Path storageDir;

	// ---------------------------------------------------------------------------
	// Helpers
	// ---------------------------------------------------------------------------

	/** A patient created without consent, as "Gem uden samtykke" leaves it. */
	private long pendingPatient() {
		return patients.save(new Patient(clinics.getReferenceById(1L), "Anna", "Testesen", "12345678", ""))
				.getId();
	}

	private ResultActions registerConsent(long patientId, byte[] signature, String consent) throws Exception {
		return mvc.perform(multipart("/api/patients/" + patientId + "/consentRegistration")
				.file(new MockMultipartFile("signature", "signature.png", "image/png", signature))
				.param("consent", consent));
	}

	/** The patient as stored in the database, not as cached in the session. */
	private Patient stored(long patientId) {
		em.flush();
		em.clear();
		return patients.findById(patientId).orElseThrow();
	}

	// ---------------------------------------------------------------------------
	// Tests
	// ---------------------------------------------------------------------------

	/**
	 * Purpose: When the patient signs on the tablet, the signature is kept as documentation and the
	 * patient becomes active with the data filled in before the consent.
	 */
	@Test
	void registeringConsentStoresSignatureAndActivatesPatient() throws Exception {
		long id = pendingPatient();
		byte[] png = TestImages.png();

		registerConsent(id, png, CONSENT).andExpect(status().isNoContent());

		Patient patient = stored(id);
		assertThat(patient.getState()).isEqualTo(Patient.State.ACTIVE);
		assertThat(patient.getConsentLanguage()).isEqualTo(Language.EN);
		assertThat(patient.getConsentDate()).isEqualTo(LocalDate.now());
		assertThat(patient.getLastName()).isEqualTo("Testesen");
		assertThat(patient.getDateOfBirth()).isNull();
		assertThat(patient.getConsentSignature().path()).startsWith("consents/").endsWith(".png");
		assertThat(Files.readAllBytes(
						storageDir.resolve(patient.getConsentSignature().path())))
				.isEqualTo(png);
	}

	/** Purpose: A file that is not an image is not accepted as a signature. */
	@Test
	void signatureThatIsNotAnImageIsRejected() throws Exception {
		long id = pendingPatient();

		registerConsent(id, "not an image".getBytes(StandardCharsets.UTF_8), CONSENT)
				.andExpect(status().isBadRequest());

		assertThat(stored(id).getState()).isEqualTo(Patient.State.PENDING);
	}

	/** Purpose: Invalid consent JSON is answered with 400, not a server error. */
	@Test
	void invalidConsentIsRejected() throws Exception {
		long id = pendingPatient();

		registerConsent(id, TestImages.png(), CONSENT.replace("\"en\"", "\"fr\""))
				.andExpect(status().isBadRequest());
		registerConsent(id, TestImages.png(), "{").andExpect(status().isBadRequest());
	}

	/**
	 * Purpose: Withdrawing consent removes the consent and the health data that needs it, and leaves
	 * the patient pending. The journal, with its findings, is kept for the retention period.
	 */
	@Test
	void withdrawingConsentRemovesConsentAndHealthData() throws Exception {
		mvc.perform(post("/api/patients/1/consentWithdrawal")).andExpect(status().isNoContent());

		Patient patient = stored(1);
		assertThat(patient.getState()).isEqualTo(Patient.State.PENDING);
		assertThat(patient.getConsentSignature()).isNull();
		assertThat(patient.getHealthEntries()).isEmpty();
		assertThat(patient.getFeet()).isNotEmpty();
		assertThat(patient.getJournalHistory()).hasSize(4);
	}
}
