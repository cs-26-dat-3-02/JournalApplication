package journal.model.finding;

import jakarta.persistence.AttributeOverride;
import jakarta.persistence.AttributeOverrides;
import jakarta.persistence.Column;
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

/** A finding as seen at one consultation: where it was marked, what was observed and the plan. */
@Entity
public class FindingRegistration {

	/** Whether the finding was new, seen again, resolved or back after being resolved. */
	public enum Type {
		FIRST,
		CONTINUED,
		RESOLVED,
		RECURRED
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

	private String objective;
	private String treatmentPlan;

	@ManyToOne(fetch = FetchType.LAZY)
	@JoinColumn(name = "marked_on_id")
	private OverviewImage markedOn;

	@OneToMany
	@JoinColumn(name = "finding_registration_id", nullable = false)
	@OrderBy("timestamp")
	private List<CloseUpImage> closeUps = new ArrayList<>();

	protected FindingRegistration() {}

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

	public List<CloseUpImage> getCloseUps() {
		return List.copyOf(closeUps);
	}

	public void describe(String placement, String objective, String plan) {
		// TODO: #25 (annotering step3+4+5)
		throw new UnsupportedOperationException("Not implemented");
	}

	public CloseUpImage addCloseUp(FileReference file) {
		// TODO: #25 (annotering step3+4+5)
		throw new UnsupportedOperationException("Not implemented");
	}
}
