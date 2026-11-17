package journal.model.foot;

import java.util.ArrayList;
import java.util.List;
import journal.model.View;
import journal.model.finding.Finding;

/** One of the patient's two feet. **/
public class Foot {

	public enum Side {
		LEFT,
		RIGHT
	}

	// Left or right.
	private final Side side;
	// All findings on this foot, both top and sole.
	private final List<Finding> findings = new ArrayList<>();

	public Foot(Side side) {
		this.side = side;
	}

	public Side getSide() {
		return side;
	}

	/* Called when a finding is first registered. (see registerFinding) */
	public void addFinding(Finding finding) {
		findings.add(finding);
	}

	/* Takes the finding off the foot. */
	public void removeFinding(Finding finding) {
		findings.remove(finding);
	}

	/* The findings that are still active for one view. Step 3 uses this to show what is "Mangler her" 
	   on the picture and under "Andre steder på fødderne". Resolved findings are left out. */
	public List<Finding> getActiveFindings(View view) {
		return findings.stream()
			.filter(finding -> finding.getState() == Finding.State.ACTIVE && finding.getView() == view)
			.toList();
	}
}
