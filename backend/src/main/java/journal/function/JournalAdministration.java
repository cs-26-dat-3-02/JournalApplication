package journal.function;

import java.util.List;
import journal.model.FileReference;
import journal.model.JournalField;
import journal.model.View;
import journal.model.foot.Foot;
import journal.model.foot.OverviewImage;
import journal.model.journal.Correction;
import journal.model.journal.JournalNote;
import journal.model.journal.JournalPeriod;
import journal.model.organisation.FootCarePractitioner;
import journal.model.organisation.Patient;


import org.springframework.stereotype.Service;

@Service
public class JournalAdministration {

	private final AccessControl accessControl;

	public JournalAdministration(AccessControl accessControl) {
		this.accessControl = accessControl;
	}

	public JournalNote createJournalNote(Patient patient, FootCarePractitioner author) {
		throw new UnsupportedOperationException("Not implemented");
	}

	public void editDraftText(JournalNote note, JournalField field, String text) {
		throw new UnsupportedOperationException("Not implemented");
	}

	public OverviewImage uploadPrimaryImage(JournalNote note, Foot foot, View view, FileReference file) {
		throw new UnsupportedOperationException("Not implemented");
	}

	public void composeJournalText(JournalNote note) {
		throw new UnsupportedOperationException("Not implemented");
	}

	public void approveJournalNote(JournalNote note) {
		throw new UnsupportedOperationException("Not implemented");
	}

	public void discardDraft(JournalNote note) {
		throw new UnsupportedOperationException("Not implemented");
	}

	public void correctJournalNote(JournalNote note, JournalField field, String text, FootCarePractitioner author) {
		throw new UnsupportedOperationException("Not implemented");
	}

	public List<JournalNote> getJournalHistory(Patient patient) {
		throw new UnsupportedOperationException("Not implemented");
	}

	public List<JournalNote> getCombinedJournal(Patient patient, JournalField field, JournalPeriod period) {
		throw new UnsupportedOperationException("Not implemented");
	}

	public List<Correction> getJournalNoteCorrections(JournalNote note) {
		throw new UnsupportedOperationException("Not implemented");
	}
}
