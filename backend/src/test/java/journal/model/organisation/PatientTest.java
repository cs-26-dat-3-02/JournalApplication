package journal.model.organisation;
import static org.junit.jupiter.api.Assertions.*;
import org.junit.jupiter.api.Test;

import journal.model.FileReference;
import journal.model.View;
import journal.model.foot.Foot;
import journal.model.journal.JournalNote;
import java.time.LocalDateTime;
import journal.model.foot.OverviewImage;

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
    @Test
    void addOverviewImageCreatesAndStoresImage() {
      //Arrange
      FootCarePractitioner author = new FootCarePractitioner();
      JournalNote note = new JournalNote(author);

      Foot foot = new Foot();
      View view = View.TOP;
      FileReference file = new FileReference("test-image.jpg");

      LocalDateTime before = LocalDateTime.now(); 

      //Act
      OverviewImage image = note.addOverviewImage(foot, view, file);
      LocalDateTime after = LocalDateTime.now();

      //Assert
      assertNotNull(image);
      assertSame(foot, image.getFoot());
      assertEquals(view, image.getView());
      assertEquals(file, image.getPhoto());

      assertNotNull(image.getTimestamp());
      assertFalse(image.getTimestamp().isBefore(before));
      assertFalse(image.getTimestamp().isAfter(after));

      assertTrue(note.getOverviewImages().contains(image));
    }
}
