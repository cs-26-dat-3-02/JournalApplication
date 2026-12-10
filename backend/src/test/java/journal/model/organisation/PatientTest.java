package journal.model.organisation;
import static org.junit.jupiter.api.Assertions.*;
import org.junit.jupiter.api.Test;

import journal.model.JournalField;
import journal.model.journal.JournalNote;


class PatientTest {
    @Test 
    void createJournalNoteCreatesDraft() {
        //Arrange
        Patient patient = new Patient();
        FootCarePractitioner author = new FootCarePractitioner();
        //Temporarily set patient to active
        patient.setState(Patient.State.ACTIVE);

        //Act
        JournalNote note = patient.createJournalNote(author);

        //Assert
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
