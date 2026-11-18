package journal.model.organisation;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import journal.model.FileReference;
import journal.model.JournalField;
import journal.model.Language;
import journal.model.foot.Foot;
import journal.model.journal.JournalNote;
import journal.model.journal.JournalPeriod;

public class Patient extends Person {

	public enum State {
		PENDING,
		ACTIVE
	}

	private State state;
	private LocalDate createdDate;
	private String shortDescription;
	private String occupation;
	private String naturalRemedies;
	private String other;
	private LocalDate consentDate;
	private FileReference consentSignature;
	private Language consentLanguage;
	private List<HealthEntry> healthEntries;
	private List<LogEntry> log;
	private List<Foot> feet;
	private List<JournalNote> journalNotes = new ArrayList<>();

	public void registerConsent(FileReference signature, Language language, PatientData data) {
		throw new UnsupportedOperationException("Not implemented");
	}

	public void updateMasterData(PatientData data) {
		throw new UnsupportedOperationException("Not implemented");
	}

	public void updateHealthData(List<HealthEntry> entries) {
		throw new UnsupportedOperationException("Not implemented");
	}

	public PatientOverview getOverview() {
		throw new UnsupportedOperationException("Not implemented");
	}

	public JournalNote createJournalNote(FootCarePractitioner author) {

		if (state != State.ACTIVE) {
			throw new IllegalStateException(
				"The patient must give consent before creating a journal note"
			);
		}

		if (author == null) {
			throw new IllegalArgumentException(
				"Author can not be null"
			);
		}

		JournalNote note = new JournalNote(author);
		journalNotes.add(note);

		return note;
	}

	public List<JournalNote> getJournalHistory() {
		throw new UnsupportedOperationException("Not implemented");
	}

	public List<JournalNote> getCombinedJournal(JournalField field, JournalPeriod period) {
		throw new UnsupportedOperationException("Not implemented");
	}

	public LocalDate lastActivity() {
		throw new UnsupportedOperationException("Not implemented");
	}

	public void setState(State state) {
		this.state = state;
	}

}
