package journal.model.organisation;

import jakarta.persistence.AttributeOverride;
import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Embedded;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Transient;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.stream.Stream;
import journal.model.FileReference;
import journal.model.JournalField;
import journal.model.Language;
import journal.model.finding.Finding;
import journal.model.foot.Foot;
import journal.model.journal.JournalNote;
import journal.model.journal.JournalPeriod;

/**
 * A patient at a clinic, with master data, health data, feet and journal notes.
 */
@Entity
public class Patient extends Person {

	/** A patient is pending until consent is registered. */
	public enum State {
		PENDING,
		ACTIVE
	}

	/*
	 * can become a problem a note has not yet been saved to database because then
	 * it is null and therefore thenComparing will throw a NullPointerException
	 */
	private static final Comparator<JournalNote> OLDEST_FIRST = Comparator.comparing(JournalNote::getCreatedDate)
			.thenComparing(JournalNote::getId);

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "clinic_id")
	private Clinic clinic;

	@Enumerated(EnumType.STRING)
	@Column(nullable = false)
	private State state;

	@Column(nullable = false)
	private LocalDate createdDate;

	private String shortDescription;
	private String occupation;
	private String naturalRemedies;
	private String other;
	private LocalDate consentDate;

	@Embedded
	@AttributeOverride(name = "path", column = @Column(name = "consent_signature_path"))
	private FileReference consentSignature;

	@Enumerated(EnumType.STRING)
	private Language consentLanguage;

	@OneToMany(cascade = CascadeType.ALL, orphanRemoval = true)
	@JoinColumn(name = "patient_id", nullable = false)
	@OrderBy("id")
	private List<HealthEntry> healthEntries = new ArrayList<>();

	// TODO: map as @OneToMany when the patient log is built
	@Transient
	private List<LogEntry> log = new ArrayList<>();

	/* Patient owns his own two feet */
	@OneToMany(cascade = CascadeType.ALL, orphanRemoval = true)
	@JoinColumn(name = "patient_id", nullable = false)
	@OrderBy("side DESC")
	private List<Foot> feet = new ArrayList<>();

	@OneToMany(mappedBy = "patient")
	private List<JournalNote> journalNotes = new ArrayList<>();

	// Purpose: copy
	public Patient(Patient patient) {
		super(patient);
		this.clinic = patient.clinic;
		this.state = patient.state;
		this.createdDate = patient.createdDate;
		this.shortDescription = patient.shortDescription;
		this.occupation = patient.occupation;
		this.naturalRemedies = patient.naturalRemedies;
		this.other = patient.other;
		this.consentDate = patient.consentDate;
		this.consentSignature = patient.consentSignature;
		this.consentLanguage = patient.consentLanguage;
		this.healthEntries = patient.healthEntries;
		this.log = patient.log;
		this.journalNotes = patient.journalNotes;
	}

	public Patient(Clinic clinic, String firstName, String phone, String description) {
		super(firstName, phone);
		this.clinic = clinic;
		this.shortDescription = description;
		this.state = State.PENDING;
		this.createdDate = LocalDate.now();
	}

	protected Patient() {
	}

	public Clinic getClinic() {
		return clinic;
	}

	public State getState() {
		return state;
	}

	public LocalDate getCreatedDate() {
		return createdDate;
	}

	public String getShortDescription() {
		return shortDescription;
	}

	public String getOccupation() {
		return occupation;
	}

	public String getNaturalRemedies() {
		return naturalRemedies;
	}

	public String getOther() {
		return other;
	}

	public LocalDate getConsentDate() {
		return consentDate;
	}

	public FileReference getConsentSignature() {
		return consentSignature;
	}

	public Language getConsentLanguage() {
		return consentLanguage;
	}

	public List<HealthEntry> getHealthEntries() {
		return List.copyOf(healthEntries);
	}

	public List<Foot> getFeet() {
		return List.copyOf(feet);
	}

	public void registerConsent(FileReference signature, Language language, PatientData data) {
		this.consentSignature = signature;
		this.consentLanguage = language;
		this.consentDate = signature != null ? LocalDate.now() : null;

		// withdrawn
		if (signature == null) {
			this.occupation = null;
			this.naturalRemedies = null;
			this.other = null;
			this.healthEntries = null;
			this.state = State.PENDING;
			this.log = null;
			this.feet = null;
			this.journalNotes = null;
		}

		// TODO: #28 (patient-rediger)
		throw new UnsupportedOperationException("Not implemented");
	}

	public void updateMasterData(PatientData data) {

		this.updatePersonData(data.person());
		this.occupation = data.occupation() != null ? data.occupation() : occupation;
		this.naturalRemedies = data.naturalRemedies() != null ? data.naturalRemedies() : naturalRemedies;
		this.other = data.other() != null ? data.other() : other;

		// TODO: #28 (patient-rediger)
	}

	public void updateHealthData(List<HealthEntry> entries) {

		this.healthEntries = entries != null ? entries : healthEntries;

		// TODO: #28 (patient-rediger)
	}

	/**
	 * What the patient overview shows: important health entries, active findings
	 * and all notes.
	 */
	public PatientOverview getOverview() {
		List<HealthEntry> important = healthEntries.stream().filter(HealthEntry::isImportant).toList();
		List<Finding> active = feet.stream()
				.flatMap(f -> f.getFindings().stream())
				.filter(f -> f.getState() == Finding.State.ACTIVE)
				.toList();
		return new PatientOverview(this, important, active, getJournalHistory());
	}

	public JournalNote createJournalNote(FootCarePractitioner author) {
		// TODO: #26 (annotering step 1+2)
		throw new UnsupportedOperationException("Not implemented");
	}

	/** All notes, newest first. */
	public List<JournalNote> getJournalHistory() {
		return journalNotes.stream().sorted(OLDEST_FIRST.reversed()).toList();
	}

	/**
	 * Approved notes with text in {@code field} within {@code period}, oldest
	 * first.
	 */
	public List<JournalNote> getCombinedJournal(JournalField field, JournalPeriod period) {
		LocalDate start = period.start(LocalDate.now());
		return journalNotes.stream()
				.filter(n -> n.getState() == JournalNote.State.APPROVED)
				.filter(n -> !n.getText(field).isBlank())
				.filter(n -> !n.getCreatedDate().isBefore(start))
				.sorted(OLDEST_FIRST)
				.toList();
	}

	/**
	 * The date the retention period is counted from, see
	 * {@link Clinic#deletionDate}: the latest of
	 * the patient's creation date and the consultation dates of their notes, drafts
	 * included. Edits of
	 * master data, consent or images do not count.
	 */
	public LocalDate lastActivity() {
		return Stream.concat(Stream.of(createdDate), journalNotes.stream().map(JournalNote::getCreatedDate))
				.max(Comparator.naturalOrder())
				.orElseThrow();
	}
}
