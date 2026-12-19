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

/**
 * Findings in a journal note, step 4: marking, describing, resolving, reopening and removing them.
 *
 * <p>The rules, and which type of registration each action gives, are in {@link Finding}. This service
 * saves the result and deletes files that are no longer used.
 */
@Service
public class FindingAdministration {

	private final FindingRepository findings;
	private final SymbolTypeRepository symbolTypes;
	private final FindingRegistrationRepository registrations;
	private final FileStorage fileStorage;

	public FindingAdministration(
			FindingRepository findings,
			SymbolTypeRepository symbolTypes,
			FindingRegistrationRepository registrations,
			FileStorage fileStorage) {
		this.findings = findings;
		this.symbolTypes = symbolTypes;
		this.registrations = registrations;
		this.fileStorage = fileStorage;
	}

	@Transactional(readOnly = true)
	public List<SymbolType> getSymbolTypes() {
		return symbolTypes.findAll();
	}

	/** The patient's active findings on one foot, seen from one view. */
	@Transactional(readOnly = true)
	public List<Finding> getActiveFinding(Patient patient, Foot.Side side, View view) {
		return patient.getFeet().stream()
				.filter(foot -> foot.getSide() == side)
				.flatMap(foot -> foot.getActiveFindings(view).stream())
				.toList();
	}

	/** Marks a new finding on an image of the draft. */
	@Transactional
	public Finding registerFinding(JournalNote note, OverviewImage image, SymbolType symbolType, Point position) {
		return findings.saveAndFlush(Finding.register(note, image, symbolType, position));
	}

	/**
	 * Marks an existing finding in the draft, or moves its mark, see {@link Finding#reRegister}.
	 *
	 * <p>The flush writes to the database at once, so a new registration has an id to return.
	 */
	@Transactional
	public FindingRegistration reRegisterFinding(
			Finding finding, JournalNote note, OverviewImage image, Point position) {
		FindingRegistration registration = finding.reRegister(note, image, position);
		findings.flush();
		return registration;
	}

	/** Saves the placement, objective findings, and treatment plan the FCP wrote for a registration. */
	@Transactional
	public void describeFinding(FindingRegistration registration, String placement, String objective, String plan) {
		registration.describe(placement, objective, plan);
	}

	/** Marks the finding as gone by adding a resolved registration to the draft. */
	@Transactional
	public void resolveFinding(Finding finding, JournalNote note) {
		finding.resolve(note);
	}

	/** Makes a resolved finding active again, see {@link Finding#reopen}. */
	@Transactional
	public FindingRegistration reopenFinding(Finding finding, JournalNote note, OverviewImage image, Point position) {
		FindingRegistration registration = finding.reopen(note, image, position);
		findings.flush();
		return registration;
	}

	/**
	 * Removes a registration from its draft and deletes its close-up files once the transaction
	 * commits. If the finding was first seen in this draft, the finding itself is deleted too.
	 */
	@Transactional
	public void removeFinding(FindingRegistration registration) {
		List<FileReference> closeUpFiles =
				registration.getCloseUps().stream().map(CloseUpImage::getFile).toList();
		Finding finding = registration.getFinding();
		boolean empty = finding.unregister(registration);
		// The registration is deleted before the finding, so no row is left that refers to a deleted finding.
		registrations.delete(registration);
		if (empty) {
			findings.delete(finding);
		}
		closeUpFiles.forEach(fileStorage::delete);
	}

	/** Adds a close-up photo to a registration. */
	@Transactional
	public CloseUpImage uploadSubImage(FindingRegistration registration, FileReference file) {
		CloseUpImage closeUp = registration.addCloseUp(file);
		registrations.saveAndFlush(registration);
		return closeUp;
	}

	/** All registrations of a finding, newest first, showing how the finding has developed. */
	@Transactional(readOnly = true)
	public List<FindingRegistration> getFindingHistory(Finding finding) {
		return finding.getHistory();
	}
}
