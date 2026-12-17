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
import journal.repository.FindingRegistrationRepository;
import journal.repository.FindingRepository;
import journal.repository.SymbolTypeRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class FindingAdministration {

	private final AccessControl accessControl;
	private final FindingRepository findings;
	private final SymbolTypeRepository symbolTypes;
	private final FindingRegistrationRepository registrations;

	public FindingAdministration(
			AccessControl accessControl,
			FindingRepository findings,
			SymbolTypeRepository symbolTypes,
			FindingRegistrationRepository registrations) {
		this.accessControl = accessControl;
		this.findings = findings;
		this.symbolTypes = symbolTypes;
		this.registrations = registrations;
	}

	@Transactional(readOnly = true)
	public List<SymbolType> getSymbolTypes() {
		return symbolTypes.findAll();
	}

	/* The Patient's active findings on one foot, seen from one view. */
	@Transactional(readOnly = true)
	public List<Finding> getActiveFinding(Patient patient, Foot.Side side, View view) {
		return patient.getFeet().stream()
				.filter(foot -> foot.getSide() == side)
				.flatMap(foot -> foot.getActiveFindings(view).stream())
				.toList();
	}

	/* Marks a new finding on an image of the draft. */
	@Transactional
	public Finding registerFinding(JournalNote note, OverviewImage image, SymbolType symbolType, Point position) {
		return findings.saveAndFlush(Finding.register(note, image, symbolType, position));
	}

	@Transactional
	public FindingRegistration reRegisterFinding(
			Finding finding, JournalNote note, OverviewImage image, Point position) {
		FindingRegistration registration = finding.reRegister(note, image, position);
		findings.flush();
		return registration;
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

	@Transactional
	public FindingRegistration reopenFinding(Finding finding, JournalNote note, OverviewImage image, Point position) {
		FindingRegistration registration = finding.reopen(note, image, position);
		findings.flush();
		return registration;
	}

	/* Takes a registration back out of its draft. A finding that was first seen there is deleted with it. */
	@Transactional
	public void removeFinding(FindingRegistration registration) {
		Finding finding = registration.getFinding();
		boolean empty = finding.unregister(registration);
		// The registration is deleted before the finding, so no row is left that refers to a deleted finding.
		registrations.delete(registration);
		if (empty) {
			findings.delete(finding);
		}
	}

	/* Adds a closeup photo to a registration */
	@Transactional
	public CloseUpImage uploadSubImage(FindingRegistration registration, FileReference file) {
		CloseUpImage closeUp = registration.addCloseUp(file);
		registrations.saveAndFlush(registration);
		return closeUp;
	}

	/* All registrations of a finding, where oldest are first. This shows how the page has developed. */
	@Transactional(readOnly = true)
	public List<FindingRegistration> getFindingHistory(Finding finding) {
		return finding.getHistory();
	}
}
