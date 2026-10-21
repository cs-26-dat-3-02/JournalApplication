package journal.model.finding;

import java.util.List;
import journal.model.FileReference;
import journal.model.Point;
import journal.model.foot.CloseUpImage;
import journal.model.foot.OverviewImage;

public class FindingRegistration {

	public enum Type {
		FIRST,
		CONTINUED,
		RESOLVED,
		RECURRED
	}

	private Type type;
	private Point position;
	private String objective;
	private String treatmentPlan;
	private OverviewImage markedOn;
	private List<CloseUpImage> closeUps;

	public void describe(String placement, String objective, String plan) {
		throw new UnsupportedOperationException("Not implemented");
	}

	public CloseUpImage addCloseUp(FileReference file) {
		throw new UnsupportedOperationException("Not implemented");
	}
}
