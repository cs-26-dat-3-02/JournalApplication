package journal.model.organisation;

import static org.junit.jupiter.api.Assertions.*;

import journal.model.JournalField;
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

	/**
	 * Purpose: The short description written when the patient was created is the starting point of
	 * the subjective text at the first consultation, as the create screen tells the practitioner.
	 *
	 * <p>The first note starts with the description. A second note starts empty, as the
	 * description only describes why the patient came the first time.
	 */
	@Test
	void firstNoteStartsWithTheShortDescription() {
		Patient patient = new Patient(null, "Anna", "Andersen", "22334455", "Ondt i venstre hæl.");
		patient.setState(Patient.State.ACTIVE);
		FootCarePractitioner author = new FootCarePractitioner();

		JournalNote first = patient.createJournalNote(author);
		JournalNote second = patient.createJournalNote(author);

		assertEquals("Ondt i venstre hæl.", first.getText(JournalField.SUBJECTIVE));
		assertEquals("", second.getText(JournalField.SUBJECTIVE));
	}
}
