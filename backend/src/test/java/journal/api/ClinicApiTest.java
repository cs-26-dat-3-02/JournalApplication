package journal.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import jakarta.persistence.EntityManager;
import journal.TestcontainersConfiguration;
import journal.model.organisation.Patient;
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
 * Creates patients through MockMvc against the dev seed in a real Postgres, where clinic 1 is
 * Fodklinikken. Each test is rolled back.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("dev")
@Import(TestcontainersConfiguration.class)
@Transactional
class ClinicApiTest {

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

	/** Sends the request "Opret patient" sends. */
	private ResultActions createPatient(long clinicId, String json) throws Exception {
		return mvc.perform(post("/api/clinics/" + clinicId + "/patients")
				.session(TestSessions.clinicAdmin(users))
				.contentType(MediaType.APPLICATION_JSON)
				.content(json));
	}

	// ---------------------------------------------------------------------------
	// Tests
	// ---------------------------------------------------------------------------

	/**
	 * Purpose: A patient can be created with only name, phone and a short description, and is
	 * pending until consent is given. The answer has the new id, so the app can go on to the consent.
	 *
	 * <p>Creates Anna Hansen in clinic 1 with a space around the first name. Expects 201 with the
	 * trimmed name and state {@code pending}, and the patient stored in clinic 1 with the phone and
	 * description.
	 */
	@Test
	void creatingPatientSavesItAsPending() throws Exception {
		String body = createPatient(1, """
						{"firstName": " Anna ", "lastName": "Hansen", "phone": "12345678",
						"description": "Ondt i hælen"}
						""")
				.andExpect(status().isCreated())
				.andExpect(jsonPath("$.firstName").value("Anna"))
				.andExpect(jsonPath("$.lastName").value("Hansen"))
				.andExpect(jsonPath("$.state").value("pending"))
				.andReturn()
				.getResponse()
				.getContentAsString();

		long id = ((Number) JsonPath.read(body, "$.id")).longValue();
		em.flush();
		em.clear();
		Patient patient = patients.findById(id).orElseThrow();
		assertThat(patient.getClinic().getId()).isEqualTo(1L);
		assertThat(patient.getPhone()).isEqualTo("12345678");
		assertThat(patient.getShortDescription()).isEqualTo("Ondt i hælen");
		assertThat(patient.getState()).isEqualTo(Patient.State.PENDING);
	}

	/**
	 * Purpose: Invalid or missing fields are answered with 400, as the form's own validation, so the
	 * backend never stores a patient the form would not accept.
	 *
	 * <p>Sends a phone with only four digits, and a patient without a last name. Both are answered with 400 by
	 * the {@link IllegalArgumentException} from {@code PatientAdministration.createPatient}.
	 */
	@Test
	void invalidPatientIsRejected() throws Exception {
		createPatient(1, """
						{"firstName": "Anna", "lastName": "Hansen", "phone": "12 34", "description": ""}
						""").andExpect(status().isBadRequest());
		createPatient(1, """
						{"firstName": "Anna", "phone": "12345678", "description": ""}
						""").andExpect(status().isBadRequest());
	}

	/**
	 * Purpose: A patient cannot be created in a clinic that does not exist, so no patient is left
	 * without a clinic.
	 *
	 * <p>Creates a valid patient in clinic 999, which the seed does not have. Expects 404 from {@code
	 * ClinicController}.
	 */
	@Test
	void unknownClinicIsNotFound() throws Exception {
		createPatient(999, """
						{"firstName": "Anna", "lastName": "Hansen", "phone": "12345678", "description": ""}
						""").andExpect(status().isNotFound());
	}

	/**
	 * Purpose: A phone number can be typed in groups, the way the clinic writes it and the screens
	 * show it, so creating a patient does not fail on "+45 12 34 56 78".
	 *
	 * <p>Expects 201, and the number stored as typed.
	 */
	@Test
	void phoneWithSpacesIsAccepted() throws Exception {
		String body = createPatient(1, """
						{"firstName": "Anna", "lastName": "Hansen", "phone": "+45 12 34 56 78",
						"description": ""}
						""")
				.andExpect(status().isCreated())
				.andReturn()
				.getResponse()
				.getContentAsString();

		long id = ((Number) JsonPath.read(body, "$.id")).longValue();
		em.flush();
		em.clear();
		assertThat(patients.findById(id).orElseThrow().getPhone()).isEqualTo("+45 12 34 56 78");
	}

	/**
	 * Purpose: A patient is found by phone number however the number is spaced, so the practitioner
	 * does not have to guess how it was typed when the patient was created.
	 *
	 * <p>Patient 1 has "97 12 34 56" in the seed. Searching for "97123456" and "9712 3456" both find
	 * patient 1.
	 */
	@Test
	void searchFindsPhoneRegardlessOfSpaces() throws Exception {
		for (String query : new String[] {"97123456", "9712 3456"}) {
			mvc.perform(get("/api/clinics/1/patients")
					.param("query", query)
					.session(TestSessions.clinicAdmin(users)))
					.andExpect(status().isOk())
					.andExpect(jsonPath("$[?(@.id == 1)]").exists());
		}
	}
}
