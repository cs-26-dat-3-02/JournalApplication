package journal.model.finding;

import jakarta.persistence.AttributeOverride;
import jakarta.persistence.AttributeOverrides;
import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Convert;
import jakarta.persistence.Embedded;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import journal.model.FileReference;
import journal.model.Point;
import journal.model.foot.CloseUpImage;
import journal.model.foot.OverviewImage;
import journal.model.journal.JournalNote;
import journal.security.EncryptedStringConverter;

/**
 * One occurrence of a finding in a journal note: where it was marked and what the practitioner
 * wrote about it.
 *
 * <p>It connects {@link Finding} and {@link JournalNote}. A finding appears in many notes and a note
 * has many findings, and the text and position belong to the combination of the two.
 *
 * <p>Position, type, text, and close-up photos can only be changed while the note is a draft.
 */
@Entity
public class FindingRegistration {

	/** Whether the finding was new, seen again, resolved or back after being resolved. */
	public enum Type {
		FIRST, // registered for the first time, ("Nyt fund").
		CONTINUED, // seen from an earlier note, ("Fortsat fund").
		RESOLVED, // gone, ("Afsluttet fund").
		RECURRED // came back after being resolved, ("Fund vendt tilbage").
	}

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "finding_id")
	private Finding finding;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "journal_note_id")
	private JournalNote note;

	@Enumerated(EnumType.STRING)
	@Column(nullable = false)
	private Type type;

	@Embedded
	@AttributeOverrides({
		@AttributeOverride(name = "x", column = @Column(name = "position_x")),
		@AttributeOverride(name = "y", column = @Column(name = "position_y"))
	})
	private Point position;

	@Convert(converter = EncryptedStringConverter.class)
	private String objective;

	@Convert(converter = EncryptedStringConverter.class)
	private String treatmentPlan;

	@ManyToOne(fetch = FetchType.LAZY)
	@JoinColumn(name = "marked_on_id")
	private OverviewImage markedOn;

	@OneToMany(cascade = CascadeType.ALL)
	@JoinColumn(name = "finding_registration_id", nullable = false)
	@OrderBy("timestamp")
	private List<CloseUpImage> closeUps = new ArrayList<>();

	protected FindingRegistration() {}

	/** Creates a registration; {@code markedOn} and {@code position} are {@code null} when resolved. */
	public FindingRegistration(Finding finding, JournalNote note, Type type, OverviewImage markedOn, Point position) {
		this.finding = finding;
		this.note = note;
		this.type = type;
		this.markedOn = markedOn;
		this.position = position;
	}

	public Long getId() {
		return id;
	}

	public Finding getFinding() {
		return finding;
	}

	public JournalNote getNote() {
		return note;
	}

	/** The registration happened at the consultation of its journal note. */
	public LocalDate getDate() {
		return note.getCreatedDate();
	}

	public Type getType() {
		return type;
	}

	/** Where it was marked on {@link #getMarkedOn()}, or {@code null} if it was not marked this time. */
	public Point getPosition() {
		return position;
	}

	public String getObjective() {
		return objective;
	}

	public String getTreatmentPlan() {
		return treatmentPlan;
	}

	/** The overview image it was marked on, or {@code null} if it was not marked this time. */
	public OverviewImage getMarkedOn() {
		return markedOn;
	}

	/** Returns an unmodifiable copy so close-ups are only added through {@link #addCloseUp}. */
	public List<CloseUpImage> getCloseUps() {
		return List.copyOf(closeUps);
	}

	/**
	 * Saves what was written about the finding in step 4 ("Gem fund"). The placement belongs to the
	 * finding itself since it stays the same across notes, while objective and treatment plan belong
	 * to this registration.
	 */
	public void describe(String placement, String objective, String plan) {
		requireDraft();
		finding.setPlacement(clean(placement));
		this.objective = clean(objective);
		this.treatmentPlan = clean(plan);
		note.markSaved();
	}

	private static String clean(String text) {
		return text == null ? "" : text.strip();
	}

	/** Adds a close-up photo to this registration. */
	public CloseUpImage addCloseUp(FileReference file) {
		requireDraft();
		CloseUpImage closeUp = new CloseUpImage(file);
		closeUps.add(closeUp);
		note.markSaved();
		return closeUp;
	}

	/** Moves the mark. Called by {@link Finding#reRegister}. */
	void moveTo(OverviewImage image, Point position) {
		requireDraft();
		this.markedOn = image;
		this.position = position;
		note.markSaved();
	}

	/** Turns this registration into a resolution and clears its mark. Called by {@link Finding#resolve}. */
	void markResolved() {
		requireDraft();
		this.type = Type.RESOLVED;
		this.markedOn = null;
		this.position = null;
		note.markSaved();
	}

	/** Undoes a resolution made in the same draft. Called by {@link Finding#reopen}. */
	void resumeAt(Type type, OverviewImage image, Point position) {
		requireDraft();
		this.type = type;
		this.markedOn = image;
		this.position = position;
		note.markSaved();
	}

	/** Approved notes are locked; a registration without a note cannot be changed either. */
	private void requireDraft() {
		if (note == null || !note.isDraft()) {
			throw new IllegalStateException("Only registrations in a draft note can be changed");
		}
	}
}
