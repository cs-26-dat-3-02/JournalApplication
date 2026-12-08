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
import journal.repository.JournalNoteRepository;


import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** The application functions for journal notes. The API calls these, not the model directly. */
@Service
public class JournalAdministration {

	private final AccessControl accessControl;
	private final JournalNoteRepository journalNoteRepository;

	public JournalAdministration(AccessControl accessControl, JournalNoteRepository journalNoteRepository) {
		this.accessControl = accessControl;
		this.journalNoteRepository = journalNoteRepository;
	}

	public JournalNote createJournalNote(Patient patient, FootCarePractitioner author) {
		JournalNote note = patient.createJournalNote(author);
		return journalNoteRepository.save(note);
	}
	
	@Transactional
	public void editDraftText(JournalNote note, JournalField field, String text) {
    note.editDraftText(field, text);

	}
	
	@Transactional
	public OverviewImage uploadPrimaryImage(JournalNote note, Foot foot, View view, FileReference file) {
		return note.addOverviewImage(foot, view, file);
	}

	public void composeJournalText(JournalNote note) {
		// TODO: #25 (annotering step3+4+5)
		throw new UnsupportedOperationException("Not implemented");
	}

	public void approveJournalNote(JournalNote note) {
		// TODO: #25 (annotering step3+4+5)
		throw new UnsupportedOperationException("Not implemented");
	}

	public void discardDraft(JournalNote note) {
		// TODO: #25 (annotering step3+4+5)
		throw new UnsupportedOperationException("Not implemented");
	}

	@Transactional
	public void correctJournalNote(JournalNote note, JournalField field, String text, FootCarePractitioner author) {
		note.correct(field, text, author);
	}

	@Transactional(readOnly = true)
	public List<JournalNote> getJournalHistory(Patient patient) {
		return patient.getJournalHistory();
	}

	@Transactional(readOnly = true)
	public List<JournalNote> getCombinedJournal(Patient patient, JournalField field, JournalPeriod period) {
		return patient.getCombinedJournal(field, period);
	}

	@Transactional(readOnly = true)
	public List<Correction> getJournalNoteCorrections(JournalNote note) {
		return note.getCorrections();
	}
}
