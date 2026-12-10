package journal.model.finding;

import static journal.model.ModelFixtures.activePatient;
import static journal.model.ModelFixtures.image;
import static journal.model.ModelFixtures.practitioner;
import static journal.model.ModelFixtures.symbolType;
import static journal.model.ModelFixtures.withId;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import journal.model.Point;
import journal.model.View;
import journal.model.foot.Foot;
import journal.model.foot.OverviewImage;
import journal.model.journal.JournalNote;
import journal.model.organisation.FootCarePractitioner;
import journal.model.organisation.Patient;
import org.junit.jupiter.api.Test;

class FindingTest {

	private final Patient patient = activePatient();
	private final FootCarePractitioner author = practitioner();
	private final SymbolType callus = symbolType("Hård hud");

	// ---------------------------------------------------------------------------
	// Helpers
	// ---------------------------------------------------------------------------

	private static final Point MIDDLE = new Point(0.5, 0.5);
	private static final Point HEEL = new Point(0.5, 0.85);

	private JournalNote draft() {
		return patient.createJournalNote(author);
	}

	/** The right sole in {@code note}, where the tests mark their findings. */
	private static OverviewImage sole(JournalNote note) {
		return image(note, Foot.Side.RIGHT, View.SOLE);
	}

	/** A finding first registered in a note that has since been approved, as at an earlier consultation. */
	private Finding findingFromEarlierNote() {
		JournalNote earlier = draft();
		Finding finding = Finding.register(earlier, sole(earlier), callus, MIDDLE);
		earlier.getRegistrations().getFirst().describe("Højre hæl", "", "");
		earlier.approve();
		return finding;
	}

	// ---------------------------------------------------------------------------
	// Tests
	// ---------------------------------------------------------------------------

	/**
	 * Purpose: A new finding starts active and is registered in the draft it was marked in, so it shows
	 * up both on the foot and in the note being written.
	 *
	 * <p>The finding is marked in the middle of the right sole. It must take the foot and view from the
	 * image, and the draft must hold one registration of type FIRST at that spot.
	 */
	@Test
	void newFindingIsActiveAndRegisteredInTheDraft() {
		JournalNote note = draft();
		OverviewImage image = sole(note);

		Finding finding = Finding.register(note, image, callus, MIDDLE);

		assertThat(finding.getState()).isEqualTo(Finding.State.ACTIVE);
		assertThat(finding.getFoot()).isSameAs(image.getFoot());
		assertThat(finding.getView()).isEqualTo(View.SOLE);
		assertThat(note.getRegistrations()).singleElement().satisfies(r -> {
			assertThat(r.getType()).isEqualTo(FindingRegistration.Type.FIRST);
			assertThat(r.getMarkedOn()).isSameAs(image);
			assertThat(r.getPosition()).isEqualTo(MIDDLE);
		});
	}

	/**
	 * Purpose: A mark must lie on the image, because positions are stored as fractions of its size and
	 * a value outside 0–1 would be drawn beside the foot.
	 *
	 * <p>x = 1.2 is to the right of the image. Finding.register throws IllegalStateException and the
	 * draft gets no registration.
	 */
	@Test
	void markOutsideTheImageIsRejected() {
		JournalNote note = draft();

		assertThatThrownBy(() -> Finding.register(note, sole(note), callus, new Point(1.2, 0.5)))
				.isInstanceOf(IllegalStateException.class);
		assertThat(note.getRegistrations()).isEmpty();
	}

	/**
	 * Purpose: A finding can only be marked on the draft's own images, so a mark never points at a photo
	 * from another consultation.
	 *
	 * <p>Both notes are drafts, but the image belongs to the first one, so marking it in the second
	 * throws IllegalStateException.
	 */
	@Test
	void imageFromAnotherNoteIsRejected() {
		JournalNote first = draft();
		JournalNote second = draft();

		assertThatThrownBy(() -> Finding.register(second, sole(first), callus, MIDDLE))
				.isInstanceOf(IllegalStateException.class);
	}

	/**
	 * Purpose: An approved note is part of the record and must not get new findings afterwards.
	 *
	 * <p>The note is approved before the mark, so Finding.register throws IllegalStateException.
	 */
	@Test
	void approvedNoteCannotGetNewFindings() {
		JournalNote note = draft();
		note.approve();

		assertThatThrownBy(() -> Finding.register(note, sole(note), callus, MIDDLE))
				.isInstanceOf(IllegalStateException.class);
	}

	/**
	 * Purpose: Marking a known finding twice in the same draft moves the mark instead of registering it
	 * twice, so the practitioner can correct a misplaced mark.
	 *
	 * <p>The finding comes from an earlier note. It is marked in the middle and then at the heel of the
	 * draft's right sole. The same CONTINUED registration must come back both times, now at the heel,
	 * and the draft must hold only that one.
	 */
	@Test
	void markingAgainInTheSameDraftMovesTheMark() {
		Finding finding = findingFromEarlierNote();
		JournalNote note = draft();

		FindingRegistration first = finding.reRegister(note, sole(note), MIDDLE);
		FindingRegistration second = finding.reRegister(note, sole(note), HEEL);

		assertThat(second).isSameAs(first);
		assertThat(second.getType()).isEqualTo(FindingRegistration.Type.CONTINUED);
		assertThat(second.getPosition()).isEqualTo(HEEL);
		assertThat(note.getRegistrations()).containsExactly(second);
	}

	/**
	 * Purpose: A finding belongs to one foot and one view, so its development is not mixed up with
	 * another place on the patient.
	 *
	 * <p>The finding is on the right sole. Marking it on the left sole or on the top of the right foot
	 * throws IllegalStateException.
	 */
	@Test
	void findingCannotMoveToAnotherFootOrView() {
		Finding finding = findingFromEarlierNote();
		JournalNote note = draft();

		assertThatThrownBy(() -> finding.reRegister(note, image(note, Foot.Side.LEFT, View.SOLE), MIDDLE))
				.isInstanceOf(IllegalStateException.class);
		assertThatThrownBy(() -> finding.reRegister(note, image(note, Foot.Side.RIGHT, View.TOP), MIDDLE))
				.isInstanceOf(IllegalStateException.class);
	}

	/**
	 * Purpose: A resolved finding is recorded as a registration of its own, so the journal shows when it
	 * went away.
	 *
	 * <p>The finding comes from an earlier note and is resolved in the draft. It must become RESOLVED,
	 * and the draft must hold a RESOLVED registration with no image and no position.
	 */
	@Test
	void resolvingAddsResolvedRegistrationWithoutMark() {
		Finding finding = findingFromEarlierNote();
		JournalNote note = draft();

		finding.resolve(note);

		assertThat(finding.getState()).isEqualTo(Finding.State.RESOLVED);
		assertThat(note.getRegistrations()).singleElement().satisfies(r -> {
			assertThat(r.getType()).isEqualTo(FindingRegistration.Type.RESOLVED);
			assertThat(r.getMarkedOn()).isNull();
			assertThat(r.getPosition()).isNull();
		});
	}

	/**
	 * Purpose: A finding first seen in the draft cannot also be resolved in it. The practitioner must
	 * remove it, otherwise the journal would claim it was both new and gone at the same visit.
	 *
	 * <p>Finding.resolve throws IllegalStateException and the finding stays ACTIVE.
	 */
	@Test
	void newFindingCannotBeResolvedInTheSameDraft() {
		JournalNote note = draft();
		Finding finding = Finding.register(note, sole(note), callus, MIDDLE);

		assertThatThrownBy(() -> finding.resolve(note)).isInstanceOf(IllegalStateException.class);
		assertThat(finding.getState()).isEqualTo(Finding.State.ACTIVE);
	}

	/**
	 * Purpose: Reopening a finding in the draft where it was resolved undoes the resolution instead of
	 * adding a second registration, so a mistaken click leaves no trace in the journal.
	 *
	 * <p>The finding is marked, resolved and reopened at the heel in the same draft. The draft must hold
	 * one CONTINUED registration at the heel, and the finding must be ACTIVE again.
	 */
	@Test
	void reopeningInTheSameDraftUndoesTheResolution() {
		Finding finding = findingFromEarlierNote();
		JournalNote note = draft();
		finding.reRegister(note, sole(note), MIDDLE);
		finding.resolve(note);

		FindingRegistration reopened = finding.reopen(note, sole(note), HEEL);

		assertThat(finding.getState()).isEqualTo(Finding.State.ACTIVE);
		assertThat(note.getRegistrations()).containsExactly(reopened);
		assertThat(reopened.getType()).isEqualTo(FindingRegistration.Type.CONTINUED);
		assertThat(reopened.getPosition()).isEqualTo(HEEL);
	}

	/**
	 * Purpose: Removing a resolution from the draft makes the finding active again, so it is not lost
	 * from the foot because of a click in an unfinished note.
	 *
	 * <p>The finding is resolved in the draft and the resolution removed. unregister returns false, since
	 * the registration from the earlier note is left, and the draft has no registrations.
	 */
	@Test
	void removingTheResolutionMakesTheFindingActiveAgain() {
		Finding finding = findingFromEarlierNote();
		JournalNote note = draft();
		finding.resolve(note);

		boolean empty = finding.unregister(note.getRegistrations().getFirst());

		assertThat(empty).isFalse();
		assertThat(finding.getState()).isEqualTo(Finding.State.ACTIVE);
		assertThat(note.getRegistrations()).isEmpty();
	}

	/**
	 * Purpose: Undoing a draft registration restores the finding's state from its earlier history,
	 * even if a previously resolved finding was reopened and then resolved again in the same draft.
	 *
	 * <p>A finding is resolved in an approved note, then reopened and resolved again in a new draft.
	 * Unregistering the draft registration must restore the finding to {@code RESOLVED}.
	 */
	@Test
	void unregisteringAfterReopenAndResolveInSameDraftRestoresResolvedState() {
		Finding finding = findingFromEarlierNote();
		JournalNote resolvedNote = draft();
		finding.resolve(resolvedNote);
		resolvedNote.approve();

		JournalNote current = draft();
		finding.reopen(current, sole(current), HEEL);
		finding.resolve(current);

		boolean empty = finding.unregister(current.getRegistrations().getFirst());

		assertThat(empty).isFalse();
		assertThat(finding.getState()).isEqualTo(Finding.State.RESOLVED);
	}

	/**
	 * Purpose: Removing a new finding's only registration tells the caller the finding is empty, so
	 * FindingAdministration deletes it instead of leaving a finding nobody has seen.
	 *
	 * <p>unregister returns true and the draft has no registrations.
	 */
	@Test
	void removingTheOnlyRegistrationEmptiesTheFinding() {
		JournalNote note = draft();
		Finding finding = Finding.register(note, sole(note), callus, MIDDLE);

		assertThat(finding.unregister(note.getRegistrations().getFirst())).isTrue();
		assertThat(note.getRegistrations()).isEmpty();
	}

	/**
	 * Purpose: A registration is matched by id when it is removed, because in a new request Hibernate
	 * hands over other objects than the ones the finding holds. Comparing with {@code ==} made "Fjern
	 * fund" fail with "The registration belongs to another finding".
	 *
	 * <p>The finding (id 1) and its registration (id 100) are saved. The registration to remove is
	 * another object with id 100, pointing to a proxy of finding 1, like the ones Hibernate loads. It
	 * must be removed from both the finding and the draft.
	 */
	@Test
	void removalMatchesTheRegistrationById() {
		JournalNote note = withId(draft(), 10);
		Finding finding = withId(Finding.register(note, sole(note), callus, MIDDLE), 1);
		withId(note.getRegistrations().getFirst(), 100);
		Finding proxy = withId(new Finding() {}, 1);
		FindingRegistration loaded =
				withId(new FindingRegistration(proxy, note, FindingRegistration.Type.FIRST, sole(note), MIDDLE), 100);

		assertThat(finding.unregister(loaded)).isTrue();
		assertThat(note.getRegistrations()).isEmpty();
	}

	/**
	 * Purpose: A finding refuses to remove another finding's registration, so a wrong id from the app
	 * cannot change the wrong finding.
	 *
	 * <p>Two findings are marked in the draft. Asking the first to remove the second's registration
	 * throws IllegalStateException, and both registrations stay in the draft.
	 */
	@Test
	void registrationOfAnotherFindingIsRejected() {
		JournalNote note = draft();
		Finding first = Finding.register(note, sole(note), callus, MIDDLE);
		Finding.register(note, sole(note), callus, HEEL);
		FindingRegistration other = note.getRegistrations().get(1);

		assertThatThrownBy(() -> first.unregister(other)).isInstanceOf(IllegalStateException.class);
		assertThat(note.getRegistrations()).hasSize(2);
	}
}
