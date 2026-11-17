package journal.model.finding;

import java.util.List;
import java.util.ArrayList;
import journal.model.FileReference;
import journal.model.Point;
import journal.model.foot.CloseUpImage;
import journal.model.foot.OverviewImage;
import journal.model.journal.JournalNote;

/** One occurence of a finding in one note: where it was marked, and what the practitioner wrote about it. 
    The type, image, and position are fixed when it is created. Only the text and the close-up photos 
	can change afterwards, and only while in draft. **/
public class FindingRegistration {

	/* What happened to the finding in this note. */
	public enum Type {
		FIRST,		// registered for the first time, ("Nyt fund"). 
		CONTINUED,	// seen from an earlier note, ("Fortsat fund"). 
		RESOLVED,	// gone, ("Afsluttet fund"). 
		RECURRED	// came back after being resolved, ("Fund vendt tilbage"). 
	}

	private final Finding finding;
	private final Type type;
	private final Point position;
	private String objective = "";
	private String treatmentPlan = "";
	private final OverviewImage markedOn;
	private final List<CloseUpImage> closeUps = new ArrayList<>();
	private JournalNote note;

	/* markedOn and position are null for a resolved registration. */
	public FindingRegistration (Finding finding, Type type, OverviewImage markedOn, Point position) {
		this.finding = finding;
		this.type = type;
		this.markedOn = markedOn;
		this.position = position;
	}

	public Finding getFinding() {
		return finding;
	}

	public Type getType() {
		return type;
	}

	public Point getPosition() {
		return position;
	}

	public OverviewImage getMarkedOn() {
		return markedOn;
	}

	public String getObjective() {
		return objective;
	}

	public String getTreatmentPlan() {
		return treatmentPlan;
	}

	/* A copy is returned, so the list can only be changed through addCloseUp. */
	public List<CloseUpImage> getCloseUp() {
		return List.copyOf(closeUps);
	}

	public JournalNote getNote() {
		return note;
	}

	/* Called by JournalNote when a registration is added to it. */
	public void attachTo(JournalNote note) {
		this.note = note;
	}

	/* Saved what is written about the finding in step 4 ("Gem fund"). The placement belongs to the 
	   finding itself, since its the same in every note. Objective and treatment plan belong to this registration.  */
	public void describe(String placement, String objective, String plan) {
		requireDraft();
		finding.setPlacement(placement == null ? "" : placement.strip());
		this.objective = objective == null ? "" : objective.strip();
		this.treatmentPlan = plan == null ? "" : plan.strip();
	}

	/* Adds a close-up photo, to this registration. */
	public CloseUpImage addCloseUp(FileReference file) {
		requireDraft();
		CloseUpImage closeUp = new CloseUpImage(file);
		closeUps.add(closeUp);
		return closeUp;
	}

	// Approved notes are locked. A registration with no note yet cannot be changed either.
	private void requireDraft() {
		if (note == null || !note.isDraft()) {
			throw new IllegalStateException("Only registrations in a draft note can be changed");
		}
	}
}
