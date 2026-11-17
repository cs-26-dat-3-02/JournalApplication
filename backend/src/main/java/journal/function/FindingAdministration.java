package journal.function;

import java.util.List;
import journal.model.FileReference;
import journal.model.Point;
import journal.model.View;
import journal.model.finding.Finding;
import journal.model.finding.FindingRegistration;
import journal.model.finding.SymbolType;
import journal.model.foot.CloseUpImage;
import journal.model.foot.Foot;
import journal.model.foot.OverviewImage;
import journal.model.journal.JournalNote;
import journal.model.organisation.Patient;
import org.springframework.stereotype.Service;

/** Step 3 and 4 of a new note (marking findings on the foot images and describing them).
    The service takes the domain objects and lets the model classes enforce the rules. **/
@Service
public class FindingAdministration {

	private final AccessControl accessControl;

	public FindingAdministration(AccessControl accessControl) {
		this.accessControl = accessControl;
	}

	/* The patient's active findings on one foot and view, so earlier findings can be shown and marked again. */
	public List<Finding> getActiveFinding(Patient patient, Foot.Side side, View view) {
		return patient.getFoot(side).getActiveFindings(view);
	}

	/* Marks a new finding on an overview image of a draft note. Nothing is created if check fails. */
	public Finding registerFinding(OverviewImage image, SymbolType symbolType, Point position) {
		// Every check comes first so nothing is created if one fails.
		// TODO: accessControl.checkAccess(), when log-in can supply the current user.
		
		// Approved notes are locked, so new findings can only be added while note is a draft.
		JournalNote note = image.getNote();
		if (!note.isDraft()) {
			throw new IllegalStateException("Findings can only be registrered in a draft note");
		} 

		// A position is 0-1 on both axes, anything else lies outside the picture.
		if (position == null || position.x() < 0 || position.x() > 1 || position.y() < 0 || position.y() > 1) {
			throw new IllegalStateException("The position must lie within the image");
		}

		// A finding loves on from consultation to consultation, until it is resolved. 
		// It remembers which view it belongs to.
		Finding finding = new Finding(image.getView(), symbolType);

		// This is the "first" registration, which holds the position and text.
		FindingRegistration registration = finding.registerFirst(image, position);
		
		// The foot keeps all its findings, so they can be found next consultation.
		image.getFoot().addFinding(finding);
		
		// The note keeps its registration, which is what is shown in steps 3-5
		note.addRegistration(registration);
		return finding;
	}

	/* An existing acive finding is seen again: it is maked on an image of the new draft. */
	public FindingRegistration reRegisterFinding(Finding finding, OverviewImage image, Point position) {
		return finding.reRegister(image.getNote(), image, position);
	}

	/* Saves the placement, objective findings and treatment plan the FCP wrote for a registration. */
	public void describeFinding(FindingRegistration registration, String placement, String objective, String plan) {
		registration.describe(placement, objective, plan);
	}

	/* The finding is gone: a resolved registration is added to the draft. */
	public void resolveFinding(Finding finding, JournalNote note) {
		finding.resolve(note);
	}

	public FindingRegistration reopenFinding(Finding finding, JournalNote note, OverviewImage image, Point position) {
		throw new UnsupportedOperationException("Not implemented");
	}

	/* Takes a registration out of its draft. A finding that only existed in this draft disappears. */
	public void removeFinding(FindingRegistration registration) {
		registration.getNote().removeRegistration(registration);
	}

	/* Adds a closeup photo to a registration */
	public CloseUpImage uploadSubImage(FindingRegistration registration, FileReference file) {
		return registration.addCloseUp(file);
	}

	/* All registrations of a finding, where oldest are first. This shows how the page has developed. */
	public List<FindingRegistration> getFindingHistory(Finding finding) {
		return finding.getHistory();
	}
}
