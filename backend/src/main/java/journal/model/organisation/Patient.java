package journal.model.organisation;

import java.time.LocalDate;
import java.util.List;
import java.util.ArrayList;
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
	private List<Foot> feet = new ArrayList<>();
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

	/* A new draft with today's date, aggregated into the patient and written by the given practitioner. */
	public JournalNote createJournalNote(FootCarePractitioner author) {
		JournalNote note = new JournalNote(this, author);
		journalNotes.add(note);
		return note;
	}

	public void removeJournalNote(JournalNote note) {
		journalNotes.remove(note);
	}

	/* Used to derive whether a note is a first consultation or a follow-up. */
	public boolean hasApprovedNoteOtherThan(JournalNote note) {
		return journalNotes.stream().anyMatch(other -> other != note && !other.isDraft());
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

	public Foot getFoot(Foot.Side side) {
		return feet.stream()
			.filter(foot -> foot.getSide() == side)
			.findFirst()
			.orElseThrow(() -> new IllegalStateException("The patient has no " + side + " foot"));
	}
}
