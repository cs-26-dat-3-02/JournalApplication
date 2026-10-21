package journal.model.foot;

import java.util.List;
import journal.model.View;
import journal.model.finding.Finding;

public class Foot {

	public enum Side {
		LEFT,
		RIGHT
	}

	private Side side;
	private List<Finding> findings;

	public List<Finding> getActiveFindings(View view) {
		throw new UnsupportedOperationException("Not implemented");
	}
}
