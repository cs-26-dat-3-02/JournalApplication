package journal.model.finding;

import java.time.LocalDate;
import java.util.List;
import journal.model.Point;
import journal.model.View;
import journal.model.foot.OverviewImage;
import journal.model.journal.JournalNote;

public class Finding {

	public enum State {
		ACTIVE,
		RESOLVED
	}

	private State state;
	private View view;
	private String placement;
	private SymbolType symbolType;
	private List<FindingRegistration> registrations;

	public FindingRegistration reRegister(JournalNote note, OverviewImage image, Point position) {
		throw new UnsupportedOperationException("Not implemented");
	}

	public void resolve(JournalNote note) {
		throw new UnsupportedOperationException("Not implemented");
	}

	public FindingRegistration reopen(JournalNote note, OverviewImage image, Point position) {
		throw new UnsupportedOperationException("Not implemented");
	}

	public Point lastPosition() {
		throw new UnsupportedOperationException("Not implemented");
	}

	public List<FindingRegistration> getHistory() {
		throw new UnsupportedOperationException("Not implemented");
	}

	public LocalDate firstRegistered() {
		throw new UnsupportedOperationException("Not implemented");
	}
}
