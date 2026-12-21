package journal.model.organisation;

import jakarta.persistence.AttributeOverride;
import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Convert;
import jakarta.persistence.Converts;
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
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.stream.Collectors;
import java.util.stream.Stream;
import journal.model.FileReference;
import journal.model.JournalField;
import journal.model.Language;
import journal.model.finding.Finding;
import journal.model.foot.Foot;
import journal.model.journal.JournalNote;
import journal.model.journal.PeriodStartStrategy;
import journal.security.EncryptedStringConverter;

/**
 * A patient at a clinic, with master data, health data, feet and journal notes.
 *
 * <p>A patient is created with both feet and is PENDING. {@link #registerConsent} makes the patient
 * ACTIVE, and only then can notes be written, since health data may not be recorded without consent.
 *
 * <p>The fields inherited from {@link Person} are encrypted with {@code @Converts} on the class, so they
 * are only encrypted for patients and not for practitioners. The patient's own text fields have
 * {@code @Convert} directly.
 */
@Entity
@Converts({
	@Convert(attributeName = "firstName", converter = EncryptedStringConverter.class),
	@Convert(attributeName = "lastName", converter = EncryptedStringConverter.class),
	@Convert(attributeName = "phone", converter = EncryptedStringConverter.class),
	@Convert(attributeName = "email", converter = EncryptedStringConverter.class),
	@Convert(attributeName = "address", converter = EncryptedStringConverter.class)
})
public class Patient extends Person {

	/** A patient is pending until consent is registered. */
	public enum State {
		PENDING,
		ACTIVE
	}

	private static final Comparator<JournalNote> OLDEST_FIRST = Comparator.comparing(JournalNote::getCreatedDate)
			.thenComparing(JournalNote::getId, Comparator.nullsLast(Comparator.naturalOrder()));

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "clinic_id")
	private Clinic clinic;

	@Enumerated(EnumType.STRING)
	@Column(nullable = false)
	private State state;

	@Column(nullable = false)
	private LocalDate createdDate;

	@Convert(converter = EncryptedStringConverter.class)
	private String shortDescription;

	@Convert(converter = EncryptedStringConverter.class)
	private String occupation;

	@Convert(converter = EncryptedStringConverter.class)
	private String naturalRemedies;

	@Convert(converter = EncryptedStringConverter.class)
	private String other;

	private LocalDate consentDate;
	private LocalDate healthUpdatedDate;

	@Embedded
	@AttributeOverride(name = "path", column = @Column(name = "consent_signature_path"))
	private FileReference consentSignature;

	@Enumerated(EnumType.STRING)
	private Language consentLanguage;

	@Convert(converter = EncryptedStringConverter.class)
	private String consentWording;

	@OneToMany(cascade = CascadeType.ALL, orphanRemoval = true)
	@JoinColumn(name = "patient_id", nullable = false)
	@OrderBy("id")
	private List<HealthEntry> healthEntries = new ArrayList<>();

	// TODO: map as @OneToMany when the patient log is built
	@Transient
	private List<LogEntry> log = new ArrayList<>();

	@OneToMany(cascade = CascadeType.ALL, orphanRemoval = true)
	@JoinColumn(name = "patient_id", nullable = false)
	@OrderBy("side DESC")
	private List<Foot> feet = new ArrayList<>();

	@OneToMany(mappedBy = "patient")
	private List<JournalNote> journalNotes = new ArrayList<>();

	public Patient(Clinic clinic, String firstName, String lastName, String phone, String description) {
		super(firstName, lastName, phone);
		this.clinic = clinic;
		this.shortDescription = description != null ? description.trim() : null;
		this.state = State.PENDING;
		this.createdDate = LocalDate.now();
		this.feet.add(new Foot(Foot.Side.RIGHT));
		this.feet.add(new Foot(Foot.Side.LEFT));
	}

	protected Patient() {}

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

	/** The date the health entries, natural remedies or other last changed, or {@code null} if never. */
	public LocalDate getHealthUpdatedDate() {
		return healthUpdatedDate;
	}

	public FileReference getConsentSignature() {
		return consentSignature;
	}

	public Language getConsentLanguage() {
		return consentLanguage;
	}

	public String getConsentWording() {
		return consentWording;
	}

	public List<HealthEntry> getHealthEntries() {
		return List.copyOf(healthEntries);
	}

	public List<Foot> getFeet() {
		return List.copyOf(feet);
	}

	/**
	 * Stores the signed consent and makes the patient active.
	 *
	 * @param wording the text the patient signed, kept in case the app's wording changes later
	 * @param data master data from the consent form, or {@code null}
	 */
	public void registerConsent(FileReference signature, Language language, String wording, PatientData data) {
		this.consentSignature = signature;
		this.consentLanguage = language;
		this.consentWording = wording;
		this.consentDate = LocalDate.now();
		this.state = State.ACTIVE;
		if (data != null) {
			updateMasterData(data);
		}
	}

	/** Updates the fields that are given; a field that is {@code null} keeps its value. */
	public void updateMasterData(PatientData data) {

		this.updatePersonData(data.person());
		this.occupation = data.occupation() != null ? data.occupation() : occupation;
		String remedies = data.naturalRemedies() != null ? data.naturalRemedies() : naturalRemedies;
		String otherText = data.other() != null ? data.other() : other;
		// Natural remedies and other are shown on the health card, so changing them is a health change.
		if (!Objects.equals(remedies, naturalRemedies) || !Objects.equals(otherText, other)) {
			this.healthUpdatedDate = LocalDate.now();
		}
		this.naturalRemedies = remedies;
		this.other = otherText;
	}

	/**
	 * Makes the health data match {@code entries}: entries with an id are updated, entries without
	 * one are added, and entries left out are removed. The list is changed in place because
	 * {@code orphanRemoval} does not allow replacing it; removed entries are deleted by Hibernate.
	 *
	 * @throws IllegalArgumentException if an id is not one of this patient's entries, or appears twice
	 */
	public void updateHealthData(List<HealthEntryData> entries) {
		Map<Long, HealthEntryData> kept = new HashMap<>();
		for (HealthEntryData data : entries) {
			if (data.id() != null && kept.put(data.id(), data) != null) {
				throw new IllegalArgumentException("Health entry " + data.id() + " appears twice");
			}
		}
		Set<Long> existing = healthEntries.stream().map(HealthEntry::getId).collect(Collectors.toSet());
		for (Long id : kept.keySet()) {
			if (!existing.contains(id)) {
				throw new IllegalArgumentException("Health entry " + id + " does not belong to the patient");
			}
		}

		healthEntries.removeIf(e -> !kept.containsKey(e.getId()));
		healthEntries.forEach(e -> e.update(kept.get(e.getId())));
		entries.stream().filter(d -> d.id() == null).map(HealthEntry::new).forEach(healthEntries::add);
		this.healthUpdatedDate = LocalDate.now();
	}

	/**
	 * What the patient overview shows: important health entries, active findings
	 * and all notes.
	 */
	public PatientOverview getOverview() {
		List<HealthEntry> important =
				healthEntries.stream().filter(HealthEntry::isImportant).toList();
		List<Finding> active = feet.stream()
				.flatMap(f -> f.getFindings().stream())
				.filter(f -> f.getState() == Finding.State.ACTIVE)
				.toList();
		return new PatientOverview(this, important, active, getJournalHistory());
	}

	/**
	 * Starts a draft for the patient.
	 *
	 * @throws IllegalStateException if the patient has not given consent
	 */
	public JournalNote createJournalNote(FootCarePractitioner author) {

		if (state != State.ACTIVE) {
			throw new IllegalStateException("The patient must give consent before creating a journal note");
		}

		if (author == null) {
			throw new IllegalArgumentException("Author can not be null");
		}

		JournalNote note = new JournalNote(this, author);
		journalNotes.add(note);

		return note;
	}

	/** All notes, newest first. */
	public List<JournalNote> getJournalHistory() {
		return journalNotes.stream().sorted(OLDEST_FIRST.reversed()).toList();
	}

	/**
	 * Approved notes with text in {@code field} within the period defined by {@code period}, oldest
	 * first.
	 */
	public List<JournalNote> getCombinedJournal(JournalField field, PeriodStartStrategy period) {
		LocalDate start = period.startDate(LocalDate.now());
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

	public void setState(State state) {
		this.state = state;
	}
}
