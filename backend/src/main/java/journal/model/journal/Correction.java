package journal.model.journal;

import java.time.LocalDateTime;
import journal.model.JournalField;
import journal.model.organisation.FootCarePractitioner;

public class Correction {

	private LocalDateTime timestamp;
	private JournalField field;
	private String previousText;
	private FootCarePractitioner madeBy;
}
