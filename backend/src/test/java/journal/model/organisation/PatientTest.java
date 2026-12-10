package journal.model.organisation;

import static org.junit.jupiter.api.Assertions.*;

import journal.model.journal.JournalNote;
import org.junit.jupiter.api.Test;

class PatientTest {

	// ---------------------------------------------------------------------------
	// Tests
	// ---------------------------------------------------------------------------

	/**
	 * Purpose: A new journal note always starts as a draft written by the practitioner who created it,
	 * so it can be edited freely until it is approved and is never attributed to someone else.
	 *
	 * <p>An empty Patient is set to ACTIVE directly with setState, standing in for registered consent,
	 * and an empty FootCarePractitioner is the author. Patient.createJournalNote must return a note in
	 * state DRAFT with that author.
	 */
	@Test
	void createJournalNoteCreatesDraft() {
		Patient patient = new Patient();
		FootCarePractitioner author = new FootCarePractitioner();
		patient.setState(Patient.State.ACTIVE);

		JournalNote note = patient.createJournalNote(author);

		assertNotNull(note);
		assertEquals(JournalNote.State.DRAFT, note.getState());
		assertEquals(author, note.getAuthor());
	}
}
