package journal.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import jakarta.persistence.EntityManager;
import java.time.LocalDate;
import java.util.List;
import journal.TestcontainersConfiguration;
import journal.model.organisation.HealthEntry;
import journal.repository.PatientRepository;
import journal.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.transaction.annotation.Transactional;

/**
 * Calls the patient API through MockMvc against the dev seed (db/dev/R__dev_seed.sql) in a real
 * Postgres. Each test is rolled back, so every test starts from the seed: patient 1 has health
 * entries 1–5 (Bistik, Pollen, Diabetes mellitus type 2, Hjertemagnyl 75 mg, Metformin 500 mg).
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("dev")
@Import(TestcontainersConfiguration.class)
@Transactional
class PatientApiTest {

	@Autowired
	private MockMvc mvc;

	@Autowired
	private PatientRepository patients;

	@Autowired
	private UserRepository users;

	@Autowired
	private EntityManager em;

	// ---------------------------------------------------------------------------
	// Helpers
	// ---------------------------------------------------------------------------

	/** Sends the request the edit screen sends when health data is saved. */
	private ResultActions postHealth(long patientId, String json) throws Exception {
		return mvc.perform(post("/api/patients/" + patientId + "/health")
				.session(TestSessions.clinicAdmin(users))
				.contentType(MediaType.APPLICATION_JSON)
				.content(json));
	}

	/** Patient 1's health entries as stored in the database, not as cached in the session. */
	private List<HealthEntry> storedEntries() {
		em.flush();
		em.clear();
		return patients.findById(1L).orElseThrow().getHealthEntries();
	}

	// ---------------------------------------------------------------------------
	// Tests
	// ---------------------------------------------------------------------------

	/**
	 * Purpose: Saving the edit screen makes the stored health data match what the practitioner sees,
	 * so an edited allergy is not lost and a removed medication is not still shown as a warning.
	 *
	 * <p>Entry 1 is edited, entry 3 is sent unchanged, entries 2, 4 and 5 are left out, and a new
	 * entry without an id is added. Expected are exactly three entries: the edited one and entry 3
	 * keep their ids, and the new one gets an id from the database.
	 */
	@Test
	void savingHealthDataUpdatesAddsAndRemoves() throws Exception {
		postHealth(1, """
				[
				{"id": 1, "category": "allergy", "name": "Bistik", "description": "Har altid adrenalinpen med.", "important": true},
				{"id": 3, "category": "diagnosis", "name": "Diabetes mellitus type 2", "description": "", "important": true},
				{"category": "medication", "name": "Marevan", "description": "", "important": true}
				]
				""").andExpect(status().isNoContent());

		List<HealthEntry> entries = storedEntries();
		assertThat(entries)
				.extracting(HealthEntry::getName)
				.containsExactly("Bistik", "Diabetes mellitus type 2", "Marevan");
		assertThat(entries.get(0).getId()).isEqualTo(1L);
		assertThat(entries.get(0).getDescription()).isEqualTo("Har altid adrenalinpen med.");
		assertThat(entries.get(1).getId()).isEqualTo(3L);
		assertThat(entries.get(2).getId()).isNotNull();
		assertThat(entries.get(2).getCategory()).isEqualTo(HealthEntry.Category.MEDICATION);
	}

	/**
	 * Purpose: "Sidst opdateret" on the health card shows when the health data changed, not the
	 * patient's latest activity, so the practitioner can tell how current allergies and medication
	 * are.
	 *
	 * <p>The seed's health data was last changed on 2 August 2026. Saving health entries sets the date
	 * to today.
	 */
	@Test
	void savingHealthDataSetsTheUpdatedDate() throws Exception {
		postHealth(1, "[]").andExpect(status().isNoContent());

		em.flush();
		em.clear();
		assertThat(patients.findById(1L).orElseThrow().getHealthUpdatedDate()).isEqualTo(LocalDate.now());
	}

	/**
	 * Purpose: Editing only master data, such as the phone, does not make the health data look newer
	 * than it is.
	 *
	 * <p>Sends patient 1's master data with a new phone and the seed's natural remedies and other.
	 * The date stays 2 August 2026.
	 */
	@Test
	void masterDataLeavesTheHealthUpdatedDate() throws Exception {
		mvc.perform(post("/api/patients/1/master")
						.session(TestSessions.clinicAdmin(users))
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"person": {"firstName": "Test", "lastName": "Testesen", "phone": "97123457",
								"email": "test@testesen.dk", "address": "Testvej 1, 1234 By",
								"dateOfBirth": "1937-10-20"},
								"occupation": "Pensionist", "naturalRemedies": "Ingen",
								"other": "Bruger indlægssåler i hverdagssko"}
								"""))
				.andExpect(status().isOk());

		em.flush();
		em.clear();
		assertThat(patients.findById(1L).orElseThrow().getHealthUpdatedDate()).isEqualTo(LocalDate.of(2026, 8, 2));
	}

	/**
	 * Purpose: A practitioner can remove the last health entry. An empty list is a valid answer, not
	 * "nothing changed".
	 *
	 * <p>Patient 1 starts with five seeded health entries. Posting {@code []} must return 204 No
	 * Content and leave no entries stored.
	 */
	@Test
	void emptyListRemovesAllEntries() throws Exception {
		postHealth(1, "[]").andExpect(status().isNoContent());

		assertThat(storedEntries()).isEmpty();
	}

	/**
	 * Purpose: An id that is not one of the patient's entries is rejected instead of being saved as a
	 * new entry or changing another patient's data.
	 *
	 * <p>Posts a health entry with id 999 for patient 1. Expected status is 400 Bad Request.
	 */
	@Test
	void unknownIdIsRejected() throws Exception {
		postHealth(1, """
				[{"id": 999, "category": "allergy", "name": "Bistik", "description": "", "important": true}]
				""").andExpect(status().isBadRequest());
	}

	/**
	 * Purpose: An entry without a name is rejected, since the edit screen never sends one.
	 *
	 * <p>Posts an allergy with a blank name for patient 1. Expected status is 400 Bad Request.
	 */
	@Test
	void entryWithoutNameIsRejected() throws Exception {
		postHealth(1, """
				[{"category": "allergy", "name": " ", "description": "", "important": false}]
				""").andExpect(status().isBadRequest());
	}

	/**
	 * Purpose: Master data can be saved when the optional fields are left empty, as the edit screen
	 * sends an empty string for e-mail, address and occupation the practitioner has not filled in.
	 *
	 * <p>Posts patient 1's master data with empty strings for e-mail, address, occupation, natural
	 * remedies and other. Expected status is 200 OK and occupation stored as empty.
	 */
	@Test
	void emptyOptionalMasterDataIsSaved() throws Exception {
		mvc.perform(post("/api/patients/1/master")
						.session(TestSessions.clinicAdmin(users))
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"person": {"firstName": "Test", "lastName": "Testesen", "phone": "97123456",
								"email": "", "address": "", "dateOfBirth": "1937-10-20"},
								"occupation": "", "naturalRemedies": "", "other": ""}
								"""))
				.andExpect(status().isOk());

		em.flush();
		em.clear();
		assertThat(patients.findById(1L).orElseThrow().getOccupation()).isEmpty();
	}

	/**
	 * Purpose: An invalid e-mail is still rejected, so only empty optional fields are let through.
	 *
	 * <p>Posts patient 1's master data with {@code "ikke en mail"} as e-mail. Expected status is 400
	 * Bad Request.
	 */
	@Test
	void invalidEmailIsRejected() throws Exception {
		mvc.perform(post("/api/patients/1/master")
						.session(TestSessions.clinicAdmin(users))
						.contentType(MediaType.APPLICATION_JSON)
						.content("""
								{"person": {"firstName": "Test", "lastName": "Testesen", "phone": "97123456",
								"email": "ikke en mail", "address": "", "dateOfBirth": "1937-10-20"},
								"occupation": "", "naturalRemedies": "", "other": ""}
								"""))
				.andExpect(status().isBadRequest());
	}

	/**
	 * Purpose: A patient is only erased before the retention period ends when the patient has asked
	 * for it, so a practitioner cannot delete a journal the clinic is obliged to keep by leaving the
	 * checkbox in the dialog unticked.
	 *
	 * <p>Posts to patient 1's deletion endpoint with {@code requestedByPatient=false}. Expected
	 * status is 400 Bad Request and patient 1 remains in the database.
	 */
	@Test
	void deletionNotRequestedByPatientIsRejected() throws Exception {
		mvc.perform(post("/api/patients/1/deletion")
						.param("requestedByPatient", "false")
						.session(TestSessions.clinicAdmin(users)))
				.andExpect(status().isBadRequest());

		em.flush();
		em.clear();
		assertThat(patients.findById(1L)).isPresent();
	}
}
