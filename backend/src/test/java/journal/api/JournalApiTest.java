package journal.api;

import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.hasSize;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.concurrent.CyclicBarrier;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import journal.TestcontainersConfiguration;
import journal.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/**
 * Calls the API through MockMvc against the dev seed (db/dev/R__dev_seed.sql) in a real Postgres.
 * Each test authenticates as user 1, Bruger Brugersen, and is rolled back, so every test starts
 * from the seed: patient 1 with approved notes 1–3, draft note 4 and four findings, of which
 * finding 3 is resolved.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("dev")
@Import(TestcontainersConfiguration.class)
@Transactional
class JournalApiTest {

	@Autowired
	private MockMvc mvc;

	@Autowired
	private UserRepository users;

	@Autowired
	private JdbcTemplate jdbc;

	// ---------------------------------------------------------------------------
	// Helpers
	// ---------------------------------------------------------------------------

	private ResultActions getAuthenticated(String path) throws Exception {
		return mvc.perform(get(path).session(TestSessions.clinicAdmin(users)));
	}

	/**
	 * Sends the request the frontend sends when a practitioner corrects an approved note: a POST to
	 * {@code /api/journal-notes/{noteId}/corrections} with the body {@code {"field": ..., "text": ...}}.
	 *
	 * @param noteId the note to correct
	 * @param field the journal field to replace, as the API names it: {@code subjective},
	 *     {@code objective} or {@code treatmentPlan}
	 * @param text the new text of that field
	 * @return the response, for the test to check with {@code andExpect}
	 */
	private ResultActions postCorrection(long noteId, String field, String text) throws Exception {
		return mvc.perform(post("/api/journal-notes/" + noteId + "/corrections")
				.session(TestSessions.clinicAdmin(users))
				.contentType(MediaType.APPLICATION_JSON)
				.content("{\"field\": \"" + field + "\", \"text\": \"" + text + "\"}"));
	}

	/**
	 * Registers finding 2 (Hård hud) on the right sole of draft note 4 without objective or treatment plan, with
	 * {@code placement} as the finding's placement, as if step 4 was left almost empty.
	 */
	private void registerInDraft(String placement) {
		jdbc.update("INSERT INTO finding_registration (finding_id, journal_note_id, marked_on_id, type,"
				+ " position_x, position_y, objective, treatment_plan)"
				+ " VALUES (2, 4, 42, 'CONTINUED', 0.57, 0.82, '', '')");
		jdbc.update("UPDATE finding SET placement = ? WHERE id = 2", placement);
	}

	private ResultActions approveDraft() throws Exception {
		return mvc.perform(post("/api/journal-notes/4/approve").session(TestSessions.clinicAdmin(users)));
	}

	// ---------------------------------------------------------------------------
	// Tests
	// ---------------------------------------------------------------------------

	/**
	 * Purpose: The overview the journal screen opens with shows the practitioner what matters before
	 * the consultation: the warnings, the open findings and the earlier visits. If it showed
	 * unimportant entries or resolved findings, the warnings that matter would drown.
	 *
	 * <p>Patient 1 has five health entries, of which Bistik, Diabetes mellitus type 2 and Hjertemagnyl
	 * 75 mg are important, four findings, of which finding 3 is resolved, and four notes, where note 1
	 * is the oldest and note 4 is a draft. Only the three important entries and the three active
	 * findings are expected, the right foot comes first, and the history is newest first with the
	 * draft included, so an unfinished consultation can be found again. Only the oldest note is titled
	 * first consultation.
	 */
	@Test
	void overviewContainsImportantEntriesActiveFindingsAndHistory() throws Exception {
		getAuthenticated("/api/patients/1/overview")
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.patient.firstName").value("Test"))
				.andExpect(jsonPath("$.patient.dateOfBirth").value("1937-10-20"))
				.andExpect(jsonPath("$.patient.feet[0].side").value("right"))
				.andExpect(jsonPath("$.importantEntries[*].name")
						.value(contains("Bistik", "Diabetes mellitus type 2", "Hjertemagnyl 75 mg")))
				.andExpect(jsonPath("$.activeFindings", hasSize(3)))
				.andExpect(jsonPath("$.journalHistory[*].id").value(contains(4, 3, 2, 1)))
				.andExpect(jsonPath("$.journalHistory[3].title").value("firstConsultation"))
				.andExpect(jsonPath("$.journalHistory[0].title").value("followUp"));
	}

	/**
	 * Purpose: The combined journal shows only approved text, oldest first, so one field reads as the
	 * course of treatment. A draft in it would present unfinished text as part of the record.
	 *
	 * <p>All four notes have subjective text, but note 4 is a draft, so only notes 1–3 are expected.
	 */
	@Test
	void combinedJournalHasApprovedNotesOldestFirst() throws Exception {
		getAuthenticated("/api/patients/1/combined-journal?field=subjective&period=all")
				.andExpect(status().isOk())
				.andExpect(jsonPath("$[*].id").value(contains(1, 2, 3)));
	}

	/**
	 * Purpose: Correcting an approved note keeps the text it replaces, so an approved note is never
	 * overwritten without a trace. Without that, nobody could see what the journal said before.
	 *
	 * <p>Note 3 is approved and has no corrections. The POST must answer 204, after which the note has
	 * exactly one correction of the subjective field, holding the old text and made by Brugersen, the
	 * user the dev profile acts as, while the note itself shows the new text.
	 */
	@Test
	void correctionKeepsThePreviousText() throws Exception {
		postCorrection(3, "subjective", "Ny tekst.").andExpect(status().isNoContent());

		getAuthenticated("/api/journal-notes/3/corrections")
				.andExpect(jsonPath("$", hasSize(1)))
				.andExpect(jsonPath("$[0].field").value("subjective"))
				.andExpect(jsonPath("$[0].previousText")
						.value("Højre storetå generer kun lidt i lukkede sko. Har fået en øm plet på ydersiden af højre"
								+ " lilletå efter at have gået i nye sko."))
				.andExpect(jsonPath("$[0].madeBy.lastName").value("Brugersen"));
		getAuthenticated("/api/patients/1/journal-notes")
				.andExpect(jsonPath("$[1].subjective").value("Ny tekst."));
	}

	/**
	 * Purpose: A finding resolved in a note is named in the note's objective text when the text is
	 * collected from the findings, so the journal says the finding is gone.
	 *
	 * <p>Resolves finding 1 (Nedgroet negl, active) in draft note 4, which has no other
	 * registrations, and collects the text. The resolved registration has no objective of its own, so
	 * the line only says it is resolved; the treatment plan stays empty.
	 */
	@ParameterizedTest
	@CsvSource({"DA, Afsluttet", "EN, Resolved", "DE, Abgeschlossen"})
	void resolvedFindingIsNamedInComposedText(String consentLanguage, String resolvedLabel) throws Exception {
		jdbc.update("UPDATE patient SET consent_language = ? WHERE id = 1", consentLanguage);
		mvc.perform(post("/api/findings/1/resolve")
						.session(TestSessions.clinicAdmin(users))
						.contentType(MediaType.APPLICATION_JSON)
						.content("{\"noteId\": 4}"))
				.andExpect(status().isNoContent());

		mvc.perform(post("/api/journal-notes/4/compose").session(TestSessions.clinicAdmin(users)))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.objective").value("• Nedgroet negl, Højre storetå · medialt: " + resolvedLabel))
				.andExpect(jsonPath("$.treatmentPlan").value(""));
	}

	/**
	 * Purpose: A draft cannot be corrected, because it is still edited freely and has no approved text
	 * to keep. Allowing it would fill the draft with corrections nobody needs.
	 *
	 * <p>Note 4 is a draft, so JournalNote.correct throws IllegalStateException, which
	 * ApiExceptionHandler answers with 409 Conflict.
	 */
	@Test
	void draftCannotBeCorrected() throws Exception {
		postCorrection(4, "subjective", "x").andExpect(status().isConflict());
	}

	/**
	 * Purpose: The API rejects a field the journal does not have, so a typo in the frontend answers
	 * with a clear 400 instead of a 500.
	 *
	 * <p>Note 3 is approved, so the only problem with the request is the field "notes", which is not
	 * subjective, objective or treatmentPlan. Names.parse throws IllegalArgumentException, which
	 * ApiExceptionHandler answers with 400 Bad Request.
	 */
	@Test
	void unknownFieldIsRejected() throws Exception {
		postCorrection(3, "notes", "x").andExpect(status().isBadRequest());
	}

	/**
	 * Purpose: A finding's development shows every registration newest first with its close-ups, so the
	 * practitioner can see whether the finding gets better or worse.
	 *
	 * <p>Finding 1, the ingrown nail on the right big toe, was registered at notes 1, 2 and 3 as
	 * registrations 101, 201 and 301, all at the same spot, and 301 has two close-ups. The finding must
	 * know the date it was first registered, the position is sent as a fraction of the image, and the
	 * close-ups are listed with their file paths in the order they were taken.
	 */
	@Test
	void findingHistoryIsNewestFirstWithCloseUps() throws Exception {
		getAuthenticated("/api/findings/1/registrations")
				.andExpect(status().isOk())
				.andExpect(jsonPath("$[*].id").value(contains(301, 201, 101)))
				.andExpect(jsonPath("$[0].finding.firstRegistered").value("2026-08-02"))
				.andExpect(jsonPath("$[0].position.x").value(0.62))
				.andExpect(
						jsonPath("$[0].closeUps[*].file").value(contains("closeups/301-1.jpg", "closeups/301-2.jpg")));
	}

	/**
	 * Purpose: The photos the JSON points to can be fetched with the right content type, so the app
	 * shows them as images, and a missing photo answers 404 instead of an error.
	 *
	 * <p>The dev profile serves files from backend/dev-storage/, where closeups/301-1.jpg exists and
	 * closeups/missing.jpg does not.
	 */
	@Test
	void servesStoredFiles() throws Exception {
		getAuthenticated("/api/files/closeups/301-1.jpg")
				.andExpect(status().isOk())
				.andExpect(content().contentType(MediaType.IMAGE_JPEG));
		getAuthenticated("/api/files/closeups/missing.jpg").andExpect(status().isNotFound());
	}

	/**
	 * Purpose: A finding is followed from note to note by where it is, so a note cannot be approved
	 * while one of its findings has no placement.
	 *
	 * <p>Finding 2 is registered in draft note 4 with an empty placement. Approving answers 409.
	 */
	@Test
	void findingWithoutPlacementBlocksApproval() throws Exception {
		registerInDraft("");

		approveDraft().andExpect(status().isConflict());
	}

	/**
	 * Purpose: Only the placement is required. A practitioner can approve a note where a finding has
	 * no objective or treatment plan, e.g. when it was only checked.
	 *
	 * <p>Finding 2 keeps its placement "Højre hæl" and the registration has no text. Approving
	 * answers 204.
	 */
	@Test
	void findingWithPlacementOnlyCanBeApproved() throws Exception {
		registerInDraft("Højre hæl");

		approveDraft().andExpect(status().isNoContent());
	}

	/**
	 * Purpose: Asking for a patient that does not exist answers 404, so the app can tell a wrong id
	 * from a server failure.
	 *
	 * <p>The seed only has patient 1, so patient 999 does not exist.
	 */
	@Test
	void unknownPatientIsNotFound() throws Exception {
		getAuthenticated("/api/patients/999/overview").andExpect(status().isNotFound());
	}

	/**
	 * Purpose: Pressing "Ny notering" again continues the practitioner's draft instead of adding a new
	 * empty one each time, which would pile up in the journal history.
	 *
	 * <p>In the seed, Bruger Brugersen already has a draft (note 4) for patient 1.
	 */
	@Test
	void newNoteContinuesTheDraft() throws Exception {
		var session = TestSessions.clinicAdmin(users);
		for (int i = 0; i < 2; i++) {
			mvc.perform(post("/api/patients/1/journal-notes").session(session))
					.andExpect(status().isCreated())
					.andExpect(jsonPath("$.id").value(4));
		}
	}
	/**
	 * Purpose: Opening the same patient's journal at the same time creates a single draft for the
	 * practitioner, so two open screens cannot start competing notes.
	 *
	 * <p>Two independent requests start together for a consenting patient with no notes. Both
	 * return the same note, which is the only one committed to the database.
	 */
	@Test
	@Transactional(propagation = Propagation.NOT_SUPPORTED)
	void simultaneousRequestsReuseTheSameNewDraft() throws Exception {
		long patientId = jdbc.queryForObject("""
				INSERT INTO patient (clinic_id, state, first_name, consent_date, consent_signature_path, consent_language)
				VALUES (1, 'ACTIVE', 'Concurrent draft test', CURRENT_DATE, 'consents/1.png', 'DA')
				RETURNING id
				""", Long.class);
		var barrier = new CyclicBarrier(2);
		String url = "/api/patients/" + patientId + "/journal-notes";

		try (var executor = Executors.newVirtualThreadPerTaskExecutor()) {
			var firstSession = TestSessions.clinicAdmin(users);
			var secondSession = TestSessions.clinicAdmin(users);
			var first = executor.submit(() -> {
				barrier.await(10, TimeUnit.SECONDS);
				return mvc.perform(post(url).session(firstSession))
						.andExpect(status().isCreated())
						.andReturn()
						.getResponse()
						.getContentAsString();
			});
			var second = executor.submit(() -> {
				barrier.await(10, TimeUnit.SECONDS);
				return mvc.perform(post(url).session(secondSession))
						.andExpect(status().isCreated())
						.andReturn()
						.getResponse()
						.getContentAsString();
			});

			assertEquals(first.get(15, TimeUnit.SECONDS), second.get(15, TimeUnit.SECONDS));
			assertEquals(
					1,
					jdbc.queryForObject(
							"SELECT count(*) FROM journal_note WHERE patient_id = ?", Integer.class, patientId));
		} finally {
			jdbc.update("DELETE FROM patient WHERE id = ?", patientId);
		}
	}
}
