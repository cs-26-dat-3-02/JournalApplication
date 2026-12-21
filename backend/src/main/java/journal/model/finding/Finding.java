package journal.model.finding;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Convert;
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
import java.util.Objects;
import journal.model.Point;
import journal.model.View;
import journal.model.foot.Foot;
import journal.model.foot.OverviewImage;
import journal.model.journal.JournalNote;
import journal.security.EncryptedStringConverter;

/**
 * A condition on one foot, e.g. a hard corn, that is followed across several notes.
 *
 * <p>The finding holds what stays the same: the type, the foot, the view and the placement. What was
 * seen at each consultation is a {@link FindingRegistration}, so a new consultation adds a
 * registration and leaves the approved ones unchanged. Together they form the finding's history.
 *
 * <table>
 *   <caption>What each method does</caption>
 *   <tr><th>Method</th><th>State before</th><th>State after</th><th>Registration type</th></tr>
 *   <tr><td>{@link #register}</td><td>none</td><td>ACTIVE</td><td>FIRST</td></tr>
 *   <tr><td>{@link #reRegister}</td><td>ACTIVE</td><td>ACTIVE</td><td>CONTINUED</td></tr>
 *   <tr><td>{@link #resolve}</td><td>ACTIVE</td><td>RESOLVED</td><td>RESOLVED</td></tr>
 *   <tr><td>{@link #reopen}</td><td>RESOLVED</td><td>ACTIVE</td><td>RECURRED</td></tr>
 * </table>
 *
 * <p>All of them need a draft note. A note has at most one registration of each finding, so if the
 * finding is already in the draft, that registration is changed instead of adding another.
 */
@Entity
public class Finding {

	/** A resolved finding is no longer active, but can be reopened if it comes back. */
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

	@Convert(converter = EncryptedStringConverter.class)
	private String placement;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "symbol_type_id")
	private SymbolType symbolType;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "foot_id")
	private Foot foot;

	@OneToMany(mappedBy = "finding", cascade = CascadeType.ALL, orphanRemoval = true)
	private List<FindingRegistration> registrations = new ArrayList<>();

	protected Finding() {}

	private Finding(SymbolType symbolType, Foot foot, View view) {
		this.view = Objects.requireNonNull(view);
		this.symbolType = Objects.requireNonNull(symbolType);
		this.foot = Objects.requireNonNull(foot);
		this.state = State.ACTIVE;
	}

	/**
	 * Marks a new finding on an image in the draft note together with its first registration, so a
	 * finding never exists without having been seen at a consultation.
	 */
	public static Finding register(JournalNote note, OverviewImage image, SymbolType symbolType, Point position) {
		requireMark(note, image, position);
		Finding finding = new Finding(symbolType, image.getFoot(), image.getView());
		FindingRegistration registration =
				new FindingRegistration(finding, note, FindingRegistration.Type.FIRST, image, position);
		note.addRegistration(registration);
		finding.registrations.add(registration);
		return finding;
	}

	public Long getId() {
		return id;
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

	/**
	 * Marks an active finding again at a later consultation. If it is already in the draft, only its
	 * mark is moved.
	 *
	 * @throws IllegalStateException if the finding is resolved, the note is approved, or the image shows
	 *     another foot or view
	 */
	public FindingRegistration reRegister(JournalNote note, OverviewImage image, Point position) {
		if (state != State.ACTIVE) {
			throw new IllegalStateException("Only an active finding can be marked again");
		}
		requireMark(note, image, position);
		requireSameFootAndView(image);
		FindingRegistration existing = registrationIn(note);
		if (existing != null) {
			existing.moveTo(image, position);
			return existing;
		}
		FindingRegistration registration =
				new FindingRegistration(this, note, FindingRegistration.Type.CONTINUED, image, position);
		note.addRegistration(registration);
		registrations.add(registration);
		return registration;
	}

	/** Where on the foot the finding is. Written by {@link FindingRegistration#describe} only. */
	void setPlacement(String placement) {
		this.placement = placement;
	}

	/**
	 * Marks the finding as gone. The resolved registration has no position of its own.
	 *
	 * @throws IllegalStateException if it is not active, the note is approved, or the finding was first
	 *     seen in this note; then it should be removed instead
	 */
	public void resolve(JournalNote note) {
		if (state != State.ACTIVE) {
			throw new IllegalStateException("Only an active finding can be resolved");
		}
		if (!note.isDraft()) {
			throw new IllegalStateException("Findings can only be resolved in a draft note");
		}
		FindingRegistration existing = registrationIn(note);
		if (existing == null) {
			FindingRegistration registration =
					new FindingRegistration(this, note, FindingRegistration.Type.RESOLVED, null, null);
			note.addRegistration(registration);
			registrations.add(registration);
		} else if (existing.getType() == FindingRegistration.Type.FIRST) {
			throw new IllegalStateException(
					"A finding first seen in this note cannot be resolved in it, remove it instead");
		} else {
			existing.markResolved();
		}
		state = State.RESOLVED;
	}

	/**
	 * Makes a resolved finding active again because it has come back. If it was resolved in the same
	 * draft, that is undone instead, so the history does not show a recurrence that never happened.
	 *
	 * @throws IllegalStateException if the finding is not resolved, the note is approved, or the image
	 *     shows another foot or view
	 */
	public FindingRegistration reopen(JournalNote note, OverviewImage image, Point position) {
		if (state != State.RESOLVED) {
			throw new IllegalStateException("Only a resolved finding can be reopened");
		}
		requireMark(note, image, position);
		requireSameFootAndView(image);
		FindingRegistration existing = registrationIn(note);
		if (existing != null) {
			// Resolved in the same draft: undo the resolution and restore the type that matches prior history.
			FindingRegistration.Type resumedType = latestTypeExcluding(existing) == FindingRegistration.Type.RESOLVED
					? FindingRegistration.Type.RECURRED
					: FindingRegistration.Type.CONTINUED;
			existing.resumeAt(resumedType, image, position);
			state = State.ACTIVE;
			return existing;
		}
		FindingRegistration registration =
				new FindingRegistration(this, note, FindingRegistration.Type.RECURRED, image, position);
		note.addRegistration(registration);
		registrations.add(registration);
		state = State.ACTIVE;
		return registration;
	}

	/**
	 * Removes a registration from its draft. The finding goes back to the state given by its latest
	 * remaining registration, e.g. it becomes active again when a resolution is removed.
	 *
	 * @return {@code true} if no registrations are left, so the caller should delete the finding
	 * @throws IllegalStateException if the registration belongs to another finding or an approved note
	 */
	public boolean unregister(FindingRegistration registration) {
		Finding owner = registration.getFinding();
		boolean sameOwner = owner == this || (id != null && owner != null && id.equals(owner.getId()));
		FindingRegistration match = registrations.stream()
				.filter(r ->
						r == registration || (r.getId() != null && r.getId().equals(registration.getId())))
				.findFirst()
				.orElse(null);
		if (!sameOwner || match == null) {
			throw new IllegalStateException("The registration belongs to another finding");
		}
		registration.getNote().removeRegistration(registration);
		registrations.remove(match);
		FindingRegistration.Type latest = latestTypeExcluding(null);
		if (latest != null) {
			state = latest == FindingRegistration.Type.RESOLVED ? State.RESOLVED : State.ACTIVE;
		}
		return registrations.isEmpty();
	}

	private FindingRegistration.Type latestTypeExcluding(FindingRegistration excluded) {
		return getHistory().stream()
				.filter(r -> r != excluded)
				.map(FindingRegistration::getType)
				.findFirst()
				.orElse(null);
	}

	private void requireSameFootAndView(OverviewImage image) {
		Foot imageFoot = image.getFoot();
		boolean sameFoot = imageFoot == foot
				|| (imageFoot != null
						&& foot != null
						&& imageFoot.getId() != null
						&& imageFoot.getId().equals(foot.getId()));
		if (!sameFoot || image.getView() != view) {
			throw new IllegalStateException("The finding belongs to another foot not on this image.");
		}
	}

	private FindingRegistration registrationIn(JournalNote note) {
		return registrations.stream()
				.filter(r -> r.getNote() == note
						|| (r.getNote() != null
								&& note != null
								&& note.getId() != null
								&& note.getId().equals(r.getNote().getId())))
				.findFirst()
				.orElse(null);
	}

	private static void requireMark(JournalNote note, OverviewImage image, Point position) {
		if (!note.isDraft()) {
			throw new IllegalStateException("Findings can only be marked in draft note");
		}
		Objects.requireNonNull(position, "position must not be null");
		if (position.x() < 0 || position.x() > 1 || position.y() < 0 || position.y() > 1) {
			throw new IllegalStateException("The position must be between 0 and 1");
		}
		if (!note.getOverviewImages().contains(image)) {
			throw new IllegalStateException("This image belongs to another note");
		}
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
						.thenComparing(FindingRegistration::getId, Comparator.nullsLast(Comparator.naturalOrder()))
						.thenComparingInt(registrations::indexOf)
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
