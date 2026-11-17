package journal.model.finding;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import journal.model.Point;
import journal.model.View;
import journal.model.foot.OverviewImage;
import journal.model.journal.JournalNote;

/** A condition on one foot. It lives across several notes. Every time it is seen, resolved or recurs,
    a new FindingRegistration is added, and earlier registrations are never changed. **/
public class Finding {

	public enum State {
		ACTIVE,
		RESOLVED
	}

	// ACTIVE until it is resolved.
	private State state = State.ACTIVE;
	private final View view;
	private String placement = "";
	private final SymbolType symbolType;
	// The history of registrations. Oldest is first.
	private final List<FindingRegistration> registrations = new ArrayList<>();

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
	
	public void setPlacement(String placement) {
		this.placement = placement;
	}

	public SymbolType getSymbolType() {
		return symbolType;
	} 

	/* The registration that creates the finding. It is added to a note by the caller. */
	public FindingRegistration registerFirst(OverviewImage image, Point position) {
		return add(FindingRegistration.Type.FIRST, image, position);
	}

	/* The finding is seen again in a later note. It is marked once more on an overview image.
	   Only an active finding can be seen again, and only in draft. */
	public FindingRegistration reRegister(JournalNote note, OverviewImage image, Point position) {
		requireState(State.ACTIVE);
		requireDraft(note);
		FindingRegistration registration = add(FindingRegistration.Type.CONTINUED, image, position);
		note.addRegistration(registration);
		return registration;
	}

	/* The finding is gone. The resolved registration has no position of its own */
	public void resolve(JournalNote note) {
		requireState(State.ACTIVE);
		requireDraft(note);
		note.addRegistration(add(FindingRegistration.Type.RESOLVED, null, null));
		state = State.RESOLVED;
	}

	public FindingRegistration reopen(JournalNote note, OverviewImage image, Point position) {
		throw new UnsupportedOperationException("Not implemented");
	}

	/* Where the finding was last marked. Used to show a resolved finding at the place it was. */
	public Point lastPosition() {
		// Walks backwards, since newest is last.
		for (int i = registrations.size() - 1; i >= 0; i--) {
			if (registrations.get(i).getPosition() != null) {
				return registrations.get(i).getPosition();
			}
		}
		throw new IllegalStateException("The finding has no registered position");
	}

	// Returns a copy of the whole history of registrations. 
	public List<FindingRegistration> getHistory() {
		return List.copyOf(registrations);
	}

	/* Takes a registration back, e.g. when it is removed from a draft. The state follows the last registration. */
	public void removeRegistration(FindingRegistration registration) {
		registrations.remove(registration);
		if (!registrations.isEmpty()) {
			FindingRegistration last = registrations.get(registrations.size() - 1);
			state = last.getType() == FindingRegistration.Type.RESOLVED ? State.RESOLVED : State.ACTIVE;
		}
	}

	/* The date of the first registration on an overview image. */
	public LocalDate firstRegistered() {
		return registrations.stream()
			.map(FindingRegistration::getMarkedOn)
			// A resolved registration has no image, so it is skipped.
			.filter(image -> image != null)
			.findFirst()
			.map(image -> image.getTimestamp().toLocalDate())
			.orElseThrow(() -> new IllegalStateException("The finding has no registration on an image"));
	}

	/* Creates a registration and adds it to the history. The tyype says what happened to the finding. */
	private FindingRegistration add(FindingRegistration.Type type, OverviewImage image, Point position) {
		FindingRegistration registration = new FindingRegistration(this, type, image, position);
		registrations.add(registration);
		return registration;
	}

	/* Functions as a guard. A finding can only change from the state it is expected in. */
	private void requireState(State required) {
		if (state != required) {
			throw new IllegalStateException("The finding must be " + required + " but is " + state);
		}
	}

	/* Approved notes are locked, so findings can only be added to a draft. */
	private static void requireDraft(JournalNote note) {
		if (!note.isDraft()) {
			throw new IllegalStateException("Findings can only be registered in a draft note");
		}
	}
}
