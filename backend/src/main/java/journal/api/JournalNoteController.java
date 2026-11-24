package journal.api;

import java.util.List;
import journal.api.json.CorrectionJson;
import journal.api.json.Names;
import journal.function.AccessControl;
import journal.function.JournalAdministration;
import journal.model.JournalField;
import journal.model.journal.JournalNote;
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
import org.springframework.web.bind.annotation.PatchMapping;

/** Corrections of a journal note. */
@RestController
@RequestMapping("/api/journal-notes/{noteId}")
@Transactional(readOnly = true)
public class JournalNoteController {

	public record CorrectionRequest(String field, String text) {}

	public record DraftTextrequest(String field, String text) {}

	private final JournalNoteRepository notes;
	private final JournalAdministration journalAdministration;
	private final AccessControl accessControl;

	public JournalNoteController(
			JournalNoteRepository notes, JournalAdministration journalAdministration, AccessControl accessControl) {
		this.notes = notes;
		this.journalAdministration = journalAdministration;
		this.accessControl = accessControl;
	}

	@PostMapping("/corrections")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	@Transactional
	public void correct(@PathVariable long noteId, @RequestBody CorrectionRequest request) {
		if (request.text() == null) {
			throw new IllegalArgumentException("text is required");
		}
		journalAdministration.correctJournalNote(
				find(noteId),
				Names.parse(JournalField.class, request.field()),
				request.text(),
				accessControl.currentPractitioner());
	}

	@GetMapping("/corrections")
	public List<CorrectionJson> corrections(@PathVariable long noteId) {
		return journalAdministration.getJournalNoteCorrections(find(noteId)).stream()
				.map(CorrectionJson::of)
				.toList();
	}

	@PatchMapping("/text")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	@Transactional
	public void editDraftText(@PathVariable long noteId, @RequestBody DraftTextrequest request) {
		if (request.text() == null) {
			throw new IllegalArgumentException("text is required");
		}
		journalAdministration.editDraftText(
				find(noteId),
				Names.parse(JournalField.class, request.field()),
				request.text()
			);
	}

	private JournalNote find(long id) {
		return notes.findById(id)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Journal note not found"));
	}
}
