package journal.api;

import java.util.List;
import journal.api.json.FindingRegistrationJson;
import journal.function.FindingAdministration;
import journal.model.Point;
import journal.model.finding.Finding;
import journal.model.foot.OverviewImage;
import journal.model.journal.JournalNote;
import journal.repository.FindingRepository;
import journal.repository.JournalNoteRepository;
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
@RequestMapping("/api/findings/{findingId}")
@Transactional(readOnly = true)
public class FindingController {

	/* A mark on one of the draft's images: which note, which image and where on it. */
	public record MarkRequest(long noteId, long overviewImageId, Point position) {}

	public record ResolveRequest(long noteId) {}

	private final FindingRepository findings;
	private final JournalNoteRepository notes;
	private final FindingAdministration findingAdministration;

	public FindingController(FindingRepository findings, JournalNoteRepository notes, FindingAdministration findingAdministration) {
		this.findings = findings;
		this.notes = notes;
		this.findingAdministration = findingAdministration;
	}

	@GetMapping("/registrations")
	public List<FindingRegistrationJson> history(@PathVariable long findingId) {
		Finding finding = findings.findById(findingId)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Finding not found"));
		return findingAdministration.getFindingHistory(finding).stream()
				.map(FindingRegistrationJson::of)
				.toList();
	}

	/* Marks an existing finding again at the draft, or moves its mark if it is already there. */
	@PostMapping("/registrations")
	@Transactional
	public FindingRegistrationJson reRegister(@PathVariable long findingId, @RequestBody MarkRequest request) {
		JournalNote note = findNote(request.noteId());
		return FindingRegistrationJson.of(findingAdministration.reRegisterFinding(find(findingId), note, imageOf(note, request.overviewImageId()), request.position()));
	}

	@PostMapping("/resolve")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	@Transactional
	public void resolve(@PathVariable long findingId, @RequestBody MarkRequest request) {
		findingAdministration.resolveFinding(find(findingId), findNote(request.noteId()));
	}

	@PostMapping("/reopen")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	@Transactional
	public FindingRegistrationJson reopen(@PathVariable long findingId, @RequestBody MarkRequest request) {
		JournalNote note = findNote(request.noteId());
		return FindingRegistrationJson.of(findingAdministration.reopenFinding(find(findingId), note, imageOf(note, request.overviewImageId()), request.position()));
	}

	private Finding find(long id) {
		return findings.findById(id)
			.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Finding not found"));
	}

	private JournalNote findNote(long id) {
		return notes.findById(id)
			.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Journal not found"));
	}

	static OverviewImage imageOf(JournalNote note, long imageId) {
		return note.getOverviewImages().stream()
			.filter(i -> i.getId() == imageId)
			.findFirst()
			.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Image not found in the note"));
	}

}
