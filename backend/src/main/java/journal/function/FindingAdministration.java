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

@Service
public class FindingAdministration {

	private final AccessControl accessControl;

	public FindingAdministration(AccessControl accessControl) {
		this.accessControl = accessControl;
	}

	public List<Finding> getActiveFinding(Patient patient, Foot.Side side, View view) {
		throw new UnsupportedOperationException("Not implemented");
	}

	public Finding registerFinding(OverviewImage image, SymbolType symbolType, Point position) {
		throw new UnsupportedOperationException("Not implemented");
	}

	public FindingRegistration reRegisterFinding(Finding finding, OverviewImage image, Point position) {
		throw new UnsupportedOperationException("Not implemented");
	}

	public void describeFinding(FindingRegistration registration, String placement, String objective, String plan) {
		throw new UnsupportedOperationException("Not implemented");
	}

	public void resolveFinding(Finding finding, JournalNote note) {
		throw new UnsupportedOperationException("Not implemented");
	}

	public FindingRegistration reopenFinding(Finding finding, JournalNote note, OverviewImage image, Point position) {
		throw new UnsupportedOperationException("Not implemented");
	}

	public void removeFinding(FindingRegistration registration) {
		throw new UnsupportedOperationException("Not implemented");
	}

	public CloseUpImage uploadSubImage(FindingRegistration registration, FileReference file) {
		throw new UnsupportedOperationException("Not implemented");
	}

	public List<FindingRegistration> getFindingHistory(Finding finding) {
		throw new UnsupportedOperationException("Not implemented");
	}
}
