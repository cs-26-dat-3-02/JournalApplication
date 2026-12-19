package journal.api;

import java.util.List;
import journal.SecurityConfig.IsFcp;
import journal.api.json.FindingJson;
import journal.api.json.FindingRegistrationJson;
import journal.function.AccessControl;
import journal.function.FindingAdministration;
import journal.model.Point;
import journal.model.finding.Finding;
import journal.model.finding.SymbolType;
import journal.model.foot.OverviewImage;
import journal.model.journal.JournalNote;
import journal.repository.FindingRepository;
import journal.repository.JournalNoteRepository;
import journal.repository.PatientRepository;
import journal.repository.SymbolTypeRepository;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

/** A finding's development across consultations. */
@RestController
@RequestMapping("/api/findings")
@Transactional(readOnly = true)
@IsFcp
public class FindingController {

	/** A mark on a draft image: optional note id (otherwise resolved from {@code overviewImageId}), image id, and position. */
	public record MarkRequest(Long noteId, long overviewImageId, Point position) {}

	/** A new finding: the image it is marked on, what kind it is, and where on the image. */
	public record RegisterRequest(long overviewImageId, long symbolTypeId, Point position) {}

	/** The draft the finding is resolved in. */
	public record ResolveRequest(long noteId) {}

	private final FindingRepository findings;
	private final JournalNoteRepository notes;
	private final SymbolTypeRepository symbolTypes;
	private final PatientRepository patients;
	private final FindingAdministration findingAdministration;
	private final AccessControl accessControl;

	public FindingController(
			FindingRepository findings,
			JournalNoteRepository notes,
			SymbolTypeRepository symbolTypes,
			PatientRepository patients,
			FindingAdministration findingAdministration,
			AccessControl accessControl) {
		this.findings = findings;
		this.notes = notes;
		this.symbolTypes = symbolTypes;
		this.patients = patients;
		this.findingAdministration = findingAdministration;
		this.accessControl = accessControl;
	}

	/** Marks a new finding on an overview image of the draft. */
	@PostMapping
	@ResponseStatus(HttpStatus.CREATED)
	@Transactional
	public FindingJson register(@RequestBody RegisterRequest request) {
		JournalNote note = findNoteByImage(request.overviewImageId());
		SymbolType symbolType = symbolTypes
				.findById(request.symbolTypeId())
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Symbol type not found"));
		return FindingJson.of(findingAdministration.registerFinding(
				note, imageOf(note, request.overviewImageId()), symbolType, request.position()));
	}

	/** The finding's history, newest first. */
	@GetMapping("/{findingId}/registrations")
	public List<FindingRegistrationJson> history(@PathVariable long findingId) {
		return findingAdministration.getFindingHistory(find(findingId)).stream()
				.map(FindingRegistrationJson::of)
				.toList();
	}

	/** Marks an existing finding again in the draft, or moves its mark if it is already there. */
	@PostMapping("/{findingId}/registrations")
	@Transactional
	public FindingRegistrationJson reRegister(@PathVariable long findingId, @RequestBody MarkRequest request) {
		JournalNote note =
				request.noteId() != null ? findNote(request.noteId()) : findNoteByImage(request.overviewImageId());
		return FindingRegistrationJson.of(findingAdministration.reRegisterFinding(
				find(findingId), note, imageOf(note, request.overviewImageId()), request.position()));
	}

	/**
	 * Marks the finding as gone in the draft.
	 *
	 * @throws IllegalArgumentException if the finding and the note belong to different patients
	 */
	@PostMapping("/{findingId}/resolve")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	@Transactional
	public void resolve(@PathVariable long findingId, @RequestBody ResolveRequest request) {
		Finding finding = find(findingId);
		JournalNote note = findNote(request.noteId());
		boolean samePatient = note.getPatient().getFeet().stream()
				.anyMatch(foot -> foot.getId().equals(finding.getFoot().getId()));
		if (!samePatient) {
			throw new IllegalArgumentException("Finding and journal note belong to different patients");
		}
		findingAdministration.resolveFinding(finding, note);
	}

	/** Makes a resolved finding active again, because it has come back. */
	@PostMapping("/{findingId}/reopen")
	@Transactional
	public FindingRegistrationJson reopen(@PathVariable long findingId, @RequestBody MarkRequest request) {
		JournalNote note =
				request.noteId() != null ? findNote(request.noteId()) : findNoteByImage(request.overviewImageId());
		return FindingRegistrationJson.of(findingAdministration.reopenFinding(
				find(findingId), note, imageOf(note, request.overviewImageId()), request.position()));
	}

	/** Loads the finding and checks that its patient belongs to the user's clinic. */
	private Finding find(long id) {
		Finding finding = findings.findById(id)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Finding not found"));
		accessControl.checkAccess(
				patients.findByFeetId(finding.getFoot().getId()).orElseThrow().getClinic());
		return finding;
	}

	private JournalNote findNote(long id) {
		return checked(notes.findById(id)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Journal not found")));
	}

	private JournalNote findNoteByImage(long overviewImageId) {
		return checked(notes.findByOverviewImagesId(overviewImageId)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Image not found in any note")));
	}

	/** Returns the note if it belongs to the user's clinic. */
	private JournalNote checked(JournalNote note) {
		accessControl.checkAccess(note.getPatient().getClinic());
		return note;
	}

	/** The image in this note, or 404 if the id belongs to another note. */
	static OverviewImage imageOf(JournalNote note, long imageId) {
		return note.getOverviewImages().stream()
				.filter(i -> i.getId() == imageId)
				.findFirst()
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Image not found in the note"));
	}
}
