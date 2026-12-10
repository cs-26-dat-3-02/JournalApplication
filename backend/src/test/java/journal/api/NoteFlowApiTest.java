package journal.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.contains;
import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.hasItem;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.not;
import static org.hamcrest.Matchers.nullValue;
import static org.hamcrest.Matchers.startsWith;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import jakarta.persistence.EntityManager;
import java.util.List;
import journal.TestImages;
import journal.TestcontainersConfiguration;
import journal.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.AbstractMockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.transaction.annotation.Transactional;

/**
 * Walks through a consultation the way the app does in steps 1–5: a new draft, photos, findings marked,
 * described, resolved or removed, and the note composed and approved or discarded.
 *
 * <p>Runs against the dev seed in a real Postgres and is rolled back after each test. Patient 1 has
 * a right foot (id 1) and a left foot (id 2). Finding 1 (Nedgroet negl) and finding 4 (Hård ligtorn)
 * are active on the top of the right foot, finding 2 (Hård hud) is active on the right sole, and
 * finding 3 is resolved. Symbol type 3 is Revne / fissur.
 *
 * <p>Every request starts with an empty persistence context, as a real request does. Otherwise the
 * whole test would share one Hibernate session, and the app's code would never see the lazy proxies
 * it gets in production.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("dev")
@Import(TestcontainersConfiguration.class)
@Transactional
class NoteFlowApiTest {

	@Autowired
	private MockMvc mvc;

	@Autowired
	private UserRepository users;

	@Autowired
	private EntityManager em;

	// ---------------------------------------------------------------------------
	// Helpers
	// ---------------------------------------------------------------------------

	private static final long RIGHT_FOOT = 1;
	private static final long CRACK = 3;

	/** Sends a request as Bruger Brugersen, after writing and forgetting what earlier requests loaded. */
	private ResultActions call(AbstractMockHttpServletRequestBuilder<?> request) throws Exception {
		em.flush();
		em.clear();
		return mvc.perform(request.session(TestSessions.clinicAdmin(users)));
	}

	private ResultActions callJson(MockHttpServletRequestBuilder request, String json) throws Exception {
		return call(request.contentType(MediaType.APPLICATION_JSON).content(json));
	}

	private static String body(ResultActions result) throws Exception {
		return result.andReturn().getResponse().getContentAsString();
	}

	private static long id(String json, String path) {
		return ((Number) JsonPath.read(json, path)).longValue();
	}

	/** Starts a new draft for patient 1, as "Ny notering" does, and returns its JSON. */
	private String newDraft() throws Exception {
		return body(call(post("/api/patients/1/journal-notes")).andExpect(status().isCreated()));
	}

	/** The id of the draft's overview image of the right foot from {@code view}: {@code top} or {@code sole}. */
	private static long rightImage(String draft, String view) {
		List<Number> ids = JsonPath.read(
				draft, "$.overviewImages[?(@.footId == " + RIGHT_FOOT + " && @.view == '" + view + "')].id");
		return ids.getFirst().longValue();
	}

	/** Marks a new crack on the draft's right sole and returns the new finding's id. */
	private long markNewCrack(String draft) throws Exception {
		String json = "{\"overviewImageId\": " + rightImage(draft, "sole") + ", \"symbolTypeId\": " + CRACK
				+ ", \"position\": {\"x\": 0.4, \"y\": 0.7}}";
		return id(body(callJson(post("/api/findings"), json).andExpect(status().isCreated())), "$.id");
	}

	/** Marks finding 1 again on the draft's right foot and returns the new registration's id. */
	private long markIngrownNailAgain(String draft) throws Exception {
		String json = "{\"noteId\": " + id(draft, "$.id") + ", \"overviewImageId\": " + rightImage(draft, "top")
				+ ", \"position\": {\"x\": 0.6, \"y\": 0.85}}";
		return id(body(callJson(post("/api/findings/1/registrations"), json).andExpect(status().isOk())), "$.id");
	}

	/** The id of the newest registration of {@code findingId}. */
	private long newestRegistration(long findingId) throws Exception {
		return id(body(call(get("/api/findings/" + findingId + "/registrations"))), "$[0].id");
	}

	private static MockMultipartFile png() {
		return new MockMultipartFile("file", "foto.png", MediaType.IMAGE_PNG_VALUE, TestImages.png());
	}

	// ---------------------------------------------------------------------------
	// Tests
	// ---------------------------------------------------------------------------

	/**
	 * Purpose: "Ny notering" gives a draft with an empty slot for each foot and view, so step 2 can show
	 * all four and findings can be marked before any photo is taken.
	 *
	 * <p>Patient 1 has given consent and already has notes, so the POST answers 201 with a follow-up
	 * draft that has four overview images without photos.
	 */
	@Test
	void newNoteIsDraftWithFourEmptyImages() throws Exception {
		call(post("/api/patients/1/journal-notes"))
				.andExpect(status().isCreated())
				.andExpect(jsonPath("$.state").value("draft"))
				.andExpect(jsonPath("$.title").value("followUp"))
				.andExpect(jsonPath("$.overviewImages", hasSize(4)))
				.andExpect(jsonPath(
						"$.overviewImages[*].photo", contains(nullValue(), nullValue(), nullValue(), nullValue())));
	}

	/**
	 * Purpose: A whole consultation ends as an approved note in the journal, with the findings'
	 * descriptions in its text and the foot showing which findings are still active.
	 *
	 * <p>A crack is marked and described, finding 1 is marked again and finding 2 is resolved. After
	 * compose, the objective has a line for the crack and the plan a line for its treatment. After
	 * approve, the note is first in the history and approved. The right sole then shows the crack but
	 * no longer finding 2.
	 */
	@Test
	void consultationEndsAsAnApprovedNote() throws Exception {
		String draft = newDraft();
		long noteId = id(draft, "$.id");
		long crack = markNewCrack(draft);
		callJson(
						patch("/api/finding-registrations/" + newestRegistration(crack)),
						"{\"placement\": \"Højre hæl\", \"objective\": \"Lille revne.\", \"plan\": \"Fed creme.\"}")
				.andExpect(status().isNoContent());
		markIngrownNailAgain(draft);
		callJson(post("/api/findings/2/resolve"), "{\"noteId\": " + noteId + "}")
				.andExpect(status().isNoContent());

		call(post("/api/journal-notes/" + noteId + "/compose"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.objective", containsString("• Revne / fissur, Højre hæl: Lille revne.")))
				.andExpect(jsonPath("$.treatmentPlan").value("• Revne / fissur: Fed creme."))
				.andExpect(jsonPath("$.registrations", hasSize(3)));
		call(post("/api/journal-notes/" + noteId + "/approve")).andExpect(status().isNoContent());

		call(get("/api/patients/1/journal-notes"))
				.andExpect(jsonPath("$[0].id").value(noteId))
				.andExpect(jsonPath("$[0].state").value("approved"));
		call(get("/api/patients/1/findings?side=right&view=sole"))
				.andExpect(jsonPath("$[*].id", hasItem((int) crack)))
				.andExpect(jsonPath("$[*].id", not(hasItem(2))));
	}

	/**
	 * Purpose: "Fjern fund" on a finding first seen in the draft deletes the finding, so nothing is left
	 * on the foot that no consultation has seen. This failed with 409 "The registration belongs to
	 * another finding" when the model compared Hibernate proxies with {@code ==}.
	 *
	 * <p>A crack is marked in a new draft and its registration removed in a later request. The DELETE
	 * answers 204, and the finding is gone, so its history answers 404.
	 */
	@Test
	void removingNewFindingDeletesIt() throws Exception {
		long crack = markNewCrack(newDraft());

		call(delete("/api/finding-registrations/" + newestRegistration(crack))).andExpect(status().isNoContent());

		call(get("/api/findings/" + crack + "/registrations")).andExpect(status().isNotFound());
	}

	/**
	 * Purpose: Removing a known finding from the draft only removes this consultation's registration, so
	 * the finding's earlier development is kept.
	 *
	 * <p>Finding 1 has registrations 301, 201 and 101. It is marked in a new draft and the mark removed
	 * again. Its history must be the three earlier registrations.
	 */
	@Test
	void removingKnownFindingKeepsItsHistory() throws Exception {
		long registration = markIngrownNailAgain(newDraft());

		call(delete("/api/finding-registrations/" + registration)).andExpect(status().isNoContent());

		call(get("/api/findings/1/registrations")).andExpect(jsonPath("$[*].id").value(contains(301, 201, 101)));
	}

	/**
	 * Purpose: Discarding a draft deletes it and the findings first seen in it, while findings from
	 * earlier consultations stay as they were.
	 *
	 * <p>A crack is marked and finding 1 marked again in a new draft, which is then discarded. The crack
	 * must be gone (404), finding 1 must still have its three earlier registrations, and the draft must
	 * no longer be in the history.
	 */
	@Test
	void discardingTheDraftKeepsEarlierFindings() throws Exception {
		String draft = newDraft();
		long noteId = id(draft, "$.id");
		long crack = markNewCrack(draft);
		markIngrownNailAgain(draft);

		call(delete("/api/journal-notes/" + noteId)).andExpect(status().isNoContent());

		call(get("/api/findings/" + crack + "/registrations")).andExpect(status().isNotFound());
		call(get("/api/findings/1/registrations")).andExpect(jsonPath("$[*].id").value(contains(301, 201, 101)));
		call(get("/api/patients/1/journal-notes")).andExpect(jsonPath("$[*].id", not(hasItem((int) noteId))));
	}

	/**
	 * Purpose: A photo from step 2 fills the draft's existing slot, also when it is retaken, so findings
	 * marked on the image stay on the photo the app shows.
	 *
	 * <p>The right sole is uploaded twice as PNG. Both answers must be the slot's own image with a stored
	 * photo under {@code overview-images/}, and the draft must still have four images.
	 */
	@Test
	void photoFillsTheDraftsSlot() throws Exception {
		String draft = newDraft();
		long noteId = id(draft, "$.id");
		long slot = rightImage(draft, "sole");
		String path = "/api/journal-notes/" + noteId + "/images/" + RIGHT_FOOT + "/sole";

		for (int i = 0; i < 2; i++) {
			call(multipart(path).file(png()))
					.andExpect(status().isOk())
					.andExpect(jsonPath("$.id").value(slot))
					.andExpect(jsonPath("$.photo", startsWith("overview-images/")));
		}
		call(get("/api/patients/1/journal-notes"))
				.andExpect(jsonPath("$[0].id").value(noteId))
				.andExpect(jsonPath("$[0].overviewImages", hasSize(4)));
	}

	/**
	 * Purpose: A close-up taken in step 4 is saved on the finding's registration, so it shows up in the
	 * finding's development.
	 *
	 * <p>A crack is marked in a new draft and a PNG uploaded as its close-up. The POST answers 201 with a
	 * file under {@code closeups/}, and the registration then has that one close-up.
	 */
	@Test
	void closeUpIsSavedOnTheRegistration() throws Exception {
		long crack = markNewCrack(newDraft());
		long registration = newestRegistration(crack);

		String file = JsonPath.read(
				body(call(multipart("/api/finding-registrations/" + registration + "/close-ups")
								.file(png()))
						.andExpect(status().isCreated())),
				"$.file");

		assertThat(file).startsWith("closeups/");
		call(get("/api/findings/" + crack + "/registrations"))
				.andExpect(jsonPath("$[0].closeUps[*].file").value(contains(file)));
	}

	/**
	 * Purpose: An approved note is locked, so neither its text nor its findings can be changed as if it
	 * were a draft.
	 *
	 * <p>A new draft is approved. Editing its text and marking a new finding on it both answer 409.
	 */
	@Test
	void approvedNoteIsLocked() throws Exception {
		String draft = newDraft();
		long noteId = id(draft, "$.id");
		call(post("/api/journal-notes/" + noteId + "/approve")).andExpect(status().isNoContent());

		callJson(patch("/api/journal-notes/" + noteId + "/text"), "{\"field\": \"subjective\", \"text\": \"x\"}")
				.andExpect(status().isConflict());
		callJson(
						post("/api/findings"),
						"{\"overviewImageId\": " + rightImage(draft, "sole") + ", \"symbolTypeId\": " + CRACK
								+ ", \"position\": {\"x\": 0.4, \"y\": 0.7}}")
				.andExpect(status().isConflict());
	}
}
