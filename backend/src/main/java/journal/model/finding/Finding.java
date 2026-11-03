package journal.model.finding;

import jakarta.persistence.Column;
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
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import journal.model.Point;
import journal.model.View;
import journal.model.foot.Foot;
import journal.model.foot.OverviewImage;
import journal.model.journal.JournalNote;

/**
 * A condition on a foot, e.g. a corn, followed over time. It gets a {@link FindingRegistration}
 * at every consultation where it is looked at.
 */
@Entity
public class Finding {

	/** A resolved finding is no longer active but can be reopened if it comes back. */
	public enum State {
		ACTIVE,
		RESOLVED
	}

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Enumerated(EnumType.STRING)
	@Column(nullable = false)
	private State state;

	@Enumerated(EnumType.STRING)
	@Column(nullable = false)
	private View view;

	private String placement;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "symbol_type_id")
	private SymbolType symbolType;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "foot_id")
	private Foot foot;

	@OneToMany(mappedBy = "finding")
	private List<FindingRegistration> registrations = new ArrayList<>();

	protected Finding() {}

	public Long getId() {
		return id;
	}

	public State getState() {
		return state;
	}

	public View getView() {
		return view;
	}

	/**
	 * Where on the foot the finding is, in words, e.g. "Højre storetå · medialt". The mark on the
	 * photo is the registration's {@link FindingRegistration#getPosition() position}.
	 */
	public String getPlacement() {
		return placement;
	}

	public SymbolType getSymbolType() {
		return symbolType;
	}

	public Foot getFoot() {
		return foot;
	}

	public FindingRegistration reRegister(JournalNote note, OverviewImage image, Point position) {
		// TODO: #26 (annotering step 1+2)
		throw new UnsupportedOperationException("Not implemented");
	}

	public void resolve(JournalNote note) {
		// TODO: #25 (annotering step3+4+5)
		throw new UnsupportedOperationException("Not implemented");
	}

	public FindingRegistration reopen(JournalNote note, OverviewImage image, Point position) {
		// TODO: #26 (annotering step 1+2)
		throw new UnsupportedOperationException("Not implemented");
	}

	/** Where the finding was last marked, or {@code null} if it never was. */
	public Point lastPosition() {
		return getHistory().stream()
				.map(FindingRegistration::getPosition)
				.filter(p -> p != null)
				.findFirst()
				.orElse(null);
	}

	/** All registrations, newest first. */
	public List<FindingRegistration> getHistory() {
		return registrations.stream()
				.sorted(Comparator.comparing(FindingRegistration::getDate)
						.thenComparing(FindingRegistration::getId)
						.reversed())
				.toList();
	}

	/** The date it was first registered, or {@code null} if it has no registrations. */
	public LocalDate firstRegistered() {
		return registrations.stream()
				.map(FindingRegistration::getDate)
				.min(Comparator.naturalOrder())
				.orElse(null);
	}
}
