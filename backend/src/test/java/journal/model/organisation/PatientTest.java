package journal.model.organisation;
import static org.junit.jupiter.api.Assertions.*;
import org.junit.jupiter.api.Test;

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
}
