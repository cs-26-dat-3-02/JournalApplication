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

/** A condition on one foot. It lives across several notes. Every time it is seen, resolved or recurs,
    a new FindingRegistration is added, and earlier registrations are never changed. **/
public class Finding {

	/* A resolved finding is no longer active but can be reopened if it comes back. */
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
	private final View view;

	private String placement = "";

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "symbol_type_id")
	private final SymbolType symbolType;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "foot_id")
	private Foot foot;

	@OneToMany(mappedBy = "finding")
	private List<FindingRegistration> registrations = new ArrayList<>();
	
	public Finding(View view, SymbolType symbolType) {
		this.view = view;
		this.symbolType = symbolType;
	}

	public State getState() {
		return state;
	}

	public View getView() {
		return view;
	}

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

	/* Where on the foot the finding is. Written by {@link FindingRegistration#describe} only. */
	void setPlacement(String placement) {
		this.placement = placement;
	}

	/* The finding is gone. The resolved registration has no position of its own */
	public void resolve(JournalNote note) {
		if (state != State.ACTIVE) {
			throw new IllegalStateException("Only an active finding can be resolved");
		}
		if (!note.isDraft()) {
			throw new IllegalStateException("Findings can only be resolved in a draft note");
		}
		FindingRegistration registration =
				new FindingRegistration(this, note, FindingRegistration.Type.RESOLVED, null, null);
		note.addRegistration(registration);
		registrations.add(registration);
		state = State.RESOLVED;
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
