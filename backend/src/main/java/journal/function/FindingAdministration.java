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
import org.springframework.transaction.annotation.Transactional;

@Service
public class FindingAdministration {

	private final AccessControl accessControl;

	public FindingAdministration(AccessControl accessControl) {
		this.accessControl = accessControl;
	}

	public List<Finding> getActiveFinding(Patient patient, Foot.Side side, View view) {
		// TODO: #26 (annotering step 1+2)
		throw new UnsupportedOperationException("Not implemented");
	}

	public Finding registerFinding(OverviewImage image, SymbolType symbolType, Point position) {
		// TODO: #26 (annotering step 1+2)
		throw new UnsupportedOperationException("Not implemented");
	}

	public FindingRegistration reRegisterFinding(Finding finding, OverviewImage image, Point position) {
		// TODO: #26 (annotering step 1+2)
		throw new UnsupportedOperationException("Not implemented");
	}

	/* Saves the placement, objective findings and treatment plan the FCP wrote for a registration. */
	@Transactional 
	public void describeFinding(FindingRegistration registration, String placement, String objective, String plan) {
		registration.describe(placement, objective, plan);
	}

	/* The finding is gone: a resolved registration is added to the draft. */
	@Transactional 
	public void resolveFinding(Finding finding, JournalNote note) {
		finding.resolve(note);
	}

	public FindingRegistration reopenFinding(Finding finding, JournalNote note, OverviewImage image, Point position) {
		// TODO: #26 (annotering step 1+2)
		throw new UnsupportedOperationException("Not implemented");
	}

	public void removeFinding(FindingRegistration registration) {
		// TODO: #26 (annotering step 1+2)
		throw new UnsupportedOperationException("Not implemented");
	}

	/* Adds a closeup photo to a registration */
	@Transactional 
	public CloseUpImage uploadSubImage(FindingRegistration registration, FileReference file) {
		return registration.addCloseUp(file);
	}

	/* All registrations of a finding, where oldest are first. This shows how the page has developed. */
	@Transactional(readOnly = true)
	public List<FindingRegistration> getFindingHistory(Finding finding) {
		return finding.getHistory();
	}
}
