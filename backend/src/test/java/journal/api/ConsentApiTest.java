package journal.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.nullValue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import jakarta.persistence.EntityManager;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDate;
import java.util.Map;
import journal.TestImages;
import journal.TestcontainersConfiguration;
import journal.api.PatientController.ConsentRequest;
import journal.model.Language;
import journal.model.organisation.Patient;
import journal.repository.ClinicRepository;
import journal.repository.PatientRepository;
import journal.repository.UserRepository;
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
import tools.jackson.databind.json.JsonMapper;

/**
 * Registers and withdraws consent through MockMvc against the dev seed in a
 * real Postgres. Each test
 * is rolled back, and a signature saved during the test is deleted again with
 * the rollback.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("dev")
@Import(TestcontainersConfiguration.class)
@Transactional
class ConsentApiTest {

	@Autowired
	private MockMvc mvc;

	@Autowired
	private PatientRepository patients;

	@Autowired
	private ClinicRepository clinics;

	@Autowired
	private UserRepository users;

	@Autowired
	private EntityManager em;

	@Autowired
	private JsonMapper json;

	@Value("${journal.storage-dir}")
	private Path storageDir;

	// ---------------------------------------------------------------------------
	// Helpers
	// ---------------------------------------------------------------------------

	/**
	 * The JSON the create-patient screen sends with the signature, with the
	 * optional fields empty.
	 */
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

	/** A patient created without consent, as "Gem uden samtykke" leaves it. */
	private long pendingPatient() {
		return patients.save(new Patient(clinics.getReferenceById(1L), "Anna", "Testesen", "12345678", ""))
				.getId();
	}

	/**
	 * Sends the multipart request the consent screen sends: the signature as a file
	 * and the JSON.
	 */
	private ResultActions registerConsent(long patientId, byte[] signature, String consent) throws Exception {
		return mvc.perform(multipart("/api/patients/" + patientId + "/consentRegistration")
				.file(new MockMultipartFile("signature", "signature.png", "image/png", signature))
				.param("consent", consent)
				.session(TestSessions.clinicAdmin(users)));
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
	 * Purpose: When the patient signs on the tablet, the signature is kept as
	 * documentation and the
	 * patient becomes active with the data filled in before the consent.
	 *
	 * <p>
	 * Registers an English consent with a PNG for a new pending patient. Expects
	 * 204, the patient
	 * active with today's date and the data, and the PNG stored under
	 * {@code consents/}. The empty
	 * date of birth is stored as {@code null}.
	 */
	@Test
	void registeringConsentStoresSignatureAndActivatesPatient() throws Exception {
		long id = pendingPatient();
		byte[] png = TestImages.png();

		registerConsent(id, png, CONSENT)
				.andDo(result -> {
					System.out.println(
							"Resolved exception: " + result.getResolvedException());

					if (result.getResolvedException() != null) {
						result.getResolvedException().printStackTrace();
					}
				})
				.andExpect(status().isNoContent());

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

	/**
	 * Purpose: A signed consent keeps the exact text the patient signed, even if
	 * the clinic later
	 * changes its name or retention period.
	 *
	 * <p>
	 * Signs the English text with the original clinic name and retention period,
	 * then updates
	 * both and fetches the patient overview. The saved text must still show the
	 * original details
	 * and line breaks.
	 */
	@Test
	void signedWordingRemainsTheSameAfterClinicDetailsChange() throws Exception {
		long id = pendingPatient();
		String wording = "May we store your information?\n\n"
				+ "Only the practitioners at Original Clinic can see your information.\n"
				+ "It will be deleted 5 years after your last visit.";
		String payload = json.writeValueAsString(Map.of("language", "en", "wording", wording));

		registerConsent(id, TestImages.png(), payload).andExpect(status().isNoContent());

		var clinic = clinics.findById(1L).orElseThrow();
		clinic.update("New Clinic Name", clinic.getAddress(), clinic.getPhone(), 10);
		assertThat(stored(id).getConsentWording()).isEqualTo(wording);
		mvc.perform(get("/api/patients/{id}/overview", id).session(TestSessions.clinicAdmin(users)))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.consentWording").value(wording));
	}

	/**
	 * Purpose: Older signatures without stored wording still load normally, without
	 * pretending that
	 * today's wording is what the patient signed back then.
	 *
	 * <p>
	 * The seeded patient already has a signature and no stored wording. The patient
	 * overview
	 * returns the signature and leaves {@code consentWording} null.
	 */
	@Test
	void legacySignatureHasNoStoredWording() throws Exception {
		mvc.perform(get("/api/patients/1/overview").session(TestSessions.clinicAdmin(users)))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.patient.consentSignature").value("consents/1.png"))
				.andExpect(jsonPath("$.consentWording").value(nullValue()));
	}

	/**
	 * Purpose: A file that is not an image is not accepted as a signature, since
	 * the signature must be
	 * shown in the app and the export.
	 *
	 * <p>
	 * Sends plain text as the signature. Expects 400 from
	 * {@code FileStorage.saveImage}, and the
	 * patient still pending.
	 */
	@Test
	void signatureThatIsNotAnImageIsRejected() throws Exception {
		long id = pendingPatient();

		registerConsent(id, "not an image".getBytes(StandardCharsets.UTF_8), CONSENT)
				.andExpect(status().isBadRequest());

		assertThat(stored(id).getState()).isEqualTo(Patient.State.PENDING);
	}

	/**
	 * Purpose: Invalid consent JSON is answered with 400, not a server error, so
	 * the app can show that
	 * the request was wrong.
	 *
	 * <p>
	 * Sends an unknown language ({@code fr}), malformed JSON and empty wording. All
	 * are answered
	 * with 400 by {@code PatientController.consentRegistration}.
	 */
	@Test
	void invalidConsentIsRejected() throws Exception {
		long id = pendingPatient();

		registerConsent(id, TestImages.png(), CONSENT.replace("\"en\"", "\"fr\""))
				.andExpect(status().isBadRequest());
		registerConsent(id, TestImages.png(), "{").andExpect(status().isBadRequest());
		registerConsent(id, TestImages.png(), "{\"language\":\"da\",\"wording\":\" \"}")
				.andExpect(status().isBadRequest());
		assertThat(stored(id).getState()).isEqualTo(Patient.State.PENDING);
	}

	/**
	 * Purpose: Withdrawing consent deletes the patient permanently, as the design's
	 * "Træk samtykke
	 * tilbage" says, so no data is kept without consent.
	 *
	 * <p>
	 * Withdraws consent for patient 1 in the seed, which has health entries,
	 * journal notes and
	 * findings. Expects 204, the patient gone, and no rows left in
	 * {@code journal_note}, {@code foot}
	 * or {@code health_entry}. The files are not deleted, since the test rolls
	 * back.
	 */
	@Test
	void withdrawingConsentDeletesThePatient() throws Exception {
		mvc.perform(post("/api/patients/1/consentWithdrawal").session(TestSessions.clinicAdmin(users)))
				.andExpect(status().isNoContent());

		em.clear();
		assertThat(patients.findById(1L)).isEmpty();
		for (String table : new String[] { "journal_note", "foot", "health_entry" }) {
			Object rows = em.createNativeQuery("SELECT count(*) FROM " + table + " WHERE patient_id = 1")
					.getSingleResult();
			assertThat(((Number) rows).longValue()).as(table).isZero();
		}
	}
}
