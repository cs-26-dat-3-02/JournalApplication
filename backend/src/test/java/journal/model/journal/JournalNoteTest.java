package journal.model.journal;

import static journal.model.ModelFixtures.activePatient;
import static journal.model.ModelFixtures.image;
import static journal.model.ModelFixtures.practitioner;
import static journal.model.ModelFixtures.symbolType;
import static journal.model.ModelFixtures.withId;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.assertj.core.api.Assertions.tuple;
import static org.junit.jupiter.api.Assertions.assertEquals;

import journal.model.FileReference;
import journal.model.JournalField;
import journal.model.Point;
import journal.model.View;
import journal.model.finding.Finding;
import journal.model.finding.FindingRegistration;
import journal.model.foot.Foot;
import journal.model.foot.OverviewImage;
import journal.model.organisation.FootCarePractitioner;
import journal.model.organisation.Patient;
import org.junit.jupiter.api.Test;

class JournalNoteTest {

	private final Patient patient = activePatient();
	private final FootCarePractitioner author = practitioner();
	private final JournalNote note = patient.createJournalNote(author);

	// ---------------------------------------------------------------------------
	// Helpers
	// ---------------------------------------------------------------------------

	private static final FileReference PHOTO = new FileReference("overview-images/a.jpg");
	private static final Point MIDDLE = new Point(0.5, 0.5);

	private Foot rightFoot() {
		return patient.getFeet().stream()
				.filter(f -> f.getSide() == Foot.Side.RIGHT)
				.findFirst()
				.orElseThrow();
	}

	// ---------------------------------------------------------------------------
	// Tests
	// ---------------------------------------------------------------------------

	/**
	 * Purpose: A new draft has an empty slot for each foot seen from above and from below, so step 2 can
	 * show all four views and findings can be marked on the drawing before any photo is taken.
	 *
	 * <p>The patient has a right and a left foot. The draft must have four overview images without
	 * photos, one per foot and view, and empty text in all fields.
	 */
	@Test
	void newDraftHasOneEmptyImagePerFootAndView() {
		assertThat(note.isDraft()).isTrue();
		assertThat(note.getOverviewImages())
				.extracting(i -> i.getFoot().getSide(), OverviewImage::getView, OverviewImage::getPhoto)
				.containsExactlyInAnyOrder(
						tuple(Foot.Side.RIGHT, View.TOP, null),
						tuple(Foot.Side.RIGHT, View.SOLE, null),
						tuple(Foot.Side.LEFT, View.TOP, null),
						tuple(Foot.Side.LEFT, View.SOLE, null));
		assertThat(note.getText(JournalField.OBJECTIVE)).isEmpty();
	}

	/**
	 * Purpose: Taking a new photo of a view replaces the photo in its slot, so findings marked on that
	 * image stay on it and the note never has two images of the same view.
	 *
	 * <p>The right sole is photographed twice. The same image must come back with the second photo, and
	 * the draft must still have four images.
	 */
	@Test
	void newPhotoReplacesTheOldOneInTheSameSlot() {
		OverviewImage first =
				note.addOverviewImage(rightFoot(), View.SOLE, new FileReference("overview-images/old.jpg"));
		OverviewImage second = note.addOverviewImage(rightFoot(), View.SOLE, PHOTO);

		assertThat(second).isSameAs(first);
		assertThat(second.getPhoto()).isEqualTo(PHOTO);
		assertThat(note.getOverviewImages()).hasSize(4);
	}

	/**
	 * Purpose: The slot is found by the foot's id, because the controller loads the foot in a new request
	 * as another object than the one the note holds. Comparing with {@code ==} added a fifth image, and
	 * findings marked on the photo were then placed on an image the app did not show.
	 *
	 * <p>The right foot is saved with id 1. The photo is uploaded for another Foot object with id 1. The
	 * right sole's existing image must get the photo, and the draft must still have four images.
	 */
	@Test
	void photoSlotIsFoundByTheFootsId() {
		withId(rightFoot(), 1);
		Foot loaded = withId(new Foot(Foot.Side.RIGHT), 1);

		OverviewImage image = note.addOverviewImage(loaded, View.SOLE, PHOTO);

		assertThat(image).isSameAs(image(note, Foot.Side.RIGHT, View.SOLE));
		assertThat(note.getOverviewImages()).hasSize(4);
	}

	/**
	 * Purpose: Step 5 collects what was written about each finding into the objective text and the
	 * treatment plan, without removing what the practitioner wrote directly and without repeating lines
	 * when the step is opened again.
	 *
	 * <p>The objective already has a line of its own. One finding is described with placement, objective
	 * and plan, and another is not described at all. After composing twice, the objective must have its
	 * own line followed by one line for the described finding, and the plan one line, named after the
	 * symbol type.
	 */
	@Test
	void composingCollectsFindingDescriptionsOnce() {
		note.editDraftText(JournalField.OBJECTIVE, "Egen tekst.");
		OverviewImage sole = image(note, Foot.Side.RIGHT, View.SOLE);
		Finding.register(note, sole, symbolType("Hård hud"), MIDDLE);
		Finding.register(note, sole, symbolType("Revne / fissur"), new Point(0.4, 0.8));
		note.getRegistrations().getFirst().describe("Højre hæl", "Fortykket hud.", "Reduceres med skalpel.");

		note.composeText("Afsluttet");
		note.composeText("Afsluttet");

		assertThat(note.getText(JournalField.OBJECTIVE))
				.isEqualTo("Egen tekst.\n• Hård hud, Højre hæl: Fortykket hud.");
		assertThat(note.getText(JournalField.TREATMENT_PLAN)).isEqualTo("• Hård hud: Reduceres med skalpel.");
	}

	/**
	 * Purpose: A note can only be registered once per finding, and only with its own registrations, so
	 * the journal never shows the same finding twice in one consultation.
	 *
	 * <p>A finding is marked in the draft. Adding another registration of it to the draft, or one that
	 * belongs to another note, throws IllegalArgumentException.
	 */
	@Test
	void findingIsRegisteredOnlyOncePerNote() {
		OverviewImage sole = image(note, Foot.Side.RIGHT, View.SOLE);
		Finding finding = Finding.register(note, sole, symbolType("Hård hud"), MIDDLE);
		JournalNote other = patient.createJournalNote(author);

		assertThatThrownBy(() -> note.addRegistration(
						new FindingRegistration(finding, note, FindingRegistration.Type.CONTINUED, sole, MIDDLE)))
				.isInstanceOf(IllegalArgumentException.class);
		assertThatThrownBy(() -> note.addRegistration(
						new FindingRegistration(finding, other, FindingRegistration.Type.CONTINUED, sole, MIDDLE)))
				.isInstanceOf(IllegalArgumentException.class);
	}

	/**
	 * Purpose: A draft gets a save time as soon as anything in it is saved, also when only photos or
	 * findings were added. The note history leaves out drafts without a save time, so a consultation
	 * that was started and left is hidden, but one with saved work is not.
	 *
	 * <p>A new draft has no save time until the right sole is photographed. A second new draft has none
	 * until a finding is marked on it.
	 */
	@Test
	void draftIsSavedWhenPhotoOrFindingIsAdded() {
		JournalNote other = patient.createJournalNote(author);
		assertThat(note.getLastSaved()).isNull();
		assertThat(other.getLastSaved()).isNull();

		note.addOverviewImage(rightFoot(), View.SOLE, PHOTO);
		Finding.register(other, image(other, Foot.Side.RIGHT, View.SOLE), symbolType("Hård hud"), MIDDLE);

		assertThat(note.getLastSaved()).isNotNull();
		assertThat(other.getLastSaved()).isNotNull();
	}

	/**
	 * Purpose: Approving locks the note, so the record cannot be edited as if it were still a draft.
	 *
	 * <p>After approve, the note has an approval time, and editing the text, composing it or approving
	 * it again throws IllegalStateException.
	 */
	@Test
	void approvedNoteIsLocked() {
		note.approve();

		assertThat(note.getApprovedDate()).isNotNull();
		assertThatThrownBy(() -> note.editDraftText(JournalField.SUBJECTIVE, "x"))
				.isInstanceOf(IllegalStateException.class);
		assertThatThrownBy(() -> note.composeText("Afsluttet")).isInstanceOf(IllegalStateException.class);
		assertThatThrownBy(note::approve).isInstanceOf(IllegalStateException.class);
	}

	/**
	 * Purpose: A correction keeps the text it replaces, but saving the same text again stores nothing, so
	 * the list of corrections only shows real changes.
	 *
	 * <p>The subjective text "Før." is approved. Correcting it to "Før." gives no correction. Correcting
	 * it to "Efter." gives one, holding "Før." and the author, while the note shows "Efter.".
	 */
	@Test
	void correctionKeepsThePreviousTextOnlyWhenItChanges() {
		note.editDraftText(JournalField.SUBJECTIVE, "Før.");
		note.approve();

		note.correct(JournalField.SUBJECTIVE, "Før.", author);
		assertThat(note.getCorrections()).isEmpty();

		note.correct(JournalField.SUBJECTIVE, "Efter.", author);
		assertThat(note.getCorrections()).singleElement().satisfies(c -> {
			assertThat(c.getField()).isEqualTo(JournalField.SUBJECTIVE);
			assertThat(c.getPreviousText()).isEqualTo("Før.");
			assertThat(c.getMadeBy()).isSameAs(author);
		});
		assertThat(note.getText(JournalField.SUBJECTIVE)).isEqualTo("Efter.");
	}

	/**
	 * Purpose: Collecting a finding twice does not duplicate a description that spans multiple lines.
	 *
	 * <p>The existing text uses Windows line endings while the generated description uses Unix line
	 * endings. The existing text is kept as-is, including the practitioner's surrounding notes.
	 */
	@Test
	void skipsAnExistingMultilineBlock() {
		String existing = "Before\r\n• Finding: Redness\r\nImproved since last visit\r\nAfter";

		assertEquals(existing, JournalNote.appendLine(existing, "• Finding: Redness\nImproved since last visit"));
	}

	/**
	 * Purpose: A shorter finding description is still added when it only matches part of a line.
	 *
	 * <p>The note already mentions persistent redness. A generated line about redness alone is still
	 * appended because it is a separate observation.
	 */
	@Test
	void appendsBlockThatOnlyMatchesPartOfLine() {
		String existing = "• Finding: Redness persists";

		assertEquals(existing + "\n• Finding: Redness", JournalNote.appendLine(existing, "• Finding: Redness"));
	}
}
