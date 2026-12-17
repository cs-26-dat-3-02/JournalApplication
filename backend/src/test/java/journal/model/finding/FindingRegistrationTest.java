package journal.model.finding;

import static journal.model.ModelFixtures.activePatient;
import static journal.model.ModelFixtures.image;
import static journal.model.ModelFixtures.practitioner;
import static journal.model.ModelFixtures.symbolType;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import journal.model.FileReference;
import journal.model.Point;
import journal.model.View;
import journal.model.foot.Foot;
import journal.model.journal.JournalNote;
import org.junit.jupiter.api.Test;

class FindingRegistrationTest {

	private final JournalNote note = activePatient().createJournalNote(practitioner());
	private final Finding finding = Finding.register(
			note, image(note, Foot.Side.RIGHT, View.SOLE), symbolType("Hård hud"), new Point(0.5, 0.5));
	private final FindingRegistration registration = note.getRegistrations().getFirst();

	// ---------------------------------------------------------------------------
	// Tests
	// ---------------------------------------------------------------------------

	/**
	 * Purpose: The description from step 4 is saved without stray whitespace, and the placement is kept
	 * on the finding, because a finding is in the same place at every consultation.
	 *
	 * <p>The text is padded with spaces and no treatment plan is given. The placement must end up on the
	 * finding, the objective on the registration, both trimmed, and the plan as an empty string rather
	 * than null.
	 */
	@Test
	void describingTrimsTextAndKeepsPlacementOnTheFinding() {
		registration.describe("  Højre hæl ", " Fortykket hård hud. ", null);

		assertThat(finding.getPlacement()).isEqualTo("Højre hæl");
		assertThat(registration.getObjective()).isEqualTo("Fortykket hård hud.");
		assertThat(registration.getTreatmentPlan()).isEmpty();
	}

	/**
	 * Purpose: Close-ups are kept in the order they were taken, so the development screen shows them as
	 * the practitioner took them.
	 *
	 * <p>Two close-ups are added. The registration must list them in that order.
	 */
	@Test
	void closeUpsKeepTheirOrder() {
		registration.addCloseUp(new FileReference("closeups/a.jpg"));
		registration.addCloseUp(new FileReference("closeups/b.jpg"));

		assertThat(registration.getCloseUps())
				.extracting(c -> c.getFile().path())
				.containsExactly("closeups/a.jpg", "closeups/b.jpg");
	}

	/**
	 * Purpose: Describing a finding and adding a close-up are saves of the draft, so a draft where only
	 * findings were worked on still has a save time and is shown in the note history.
	 *
	 * <p>Two new drafts each get a registration that is built directly, so neither draft has a save time
	 * yet. One registration is described and the other gets a close-up. Both drafts must then have a
	 * save time.
	 */
	@Test
	void describingOrAddingCloseUpSavesTheDraft() {
		JournalNote described = activePatient().createJournalNote(practitioner());
		JournalNote photographed = activePatient().createJournalNote(practitioner());
		FindingRegistration first = new FindingRegistration(
				finding, described, FindingRegistration.Type.CONTINUED, null, new Point(0.5, 0.5));
		FindingRegistration second = new FindingRegistration(
				finding, photographed, FindingRegistration.Type.CONTINUED, null, new Point(0.5, 0.5));
		assertThat(described.getLastSaved()).isNull();
		assertThat(photographed.getLastSaved()).isNull();

		first.describe("Højre hæl", "Fortykket hud.", "");
		second.addCloseUp(new FileReference("closeups/a.jpg"));

		assertThat(described.getLastSaved()).isNotNull();
		assertThat(photographed.getLastSaved()).isNotNull();
	}

	/**
	 * Purpose: Once the note is approved, what was written and photographed for a finding is locked, so
	 * the record cannot change without a trace.
	 *
	 * <p>The note is approved first. Both describe and addCloseUp throw IllegalStateException.
	 */
	@Test
	void approvedRegistrationIsLocked() {
		registration.describe("Højre hæl", "", "");
		note.approve();

		assertThatThrownBy(() -> registration.describe("Hæl", "x", "y")).isInstanceOf(IllegalStateException.class);
		assertThatThrownBy(() -> registration.addCloseUp(new FileReference("closeups/a.jpg")))
				.isInstanceOf(IllegalStateException.class);
	}
}
