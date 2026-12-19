package journal.api;

import java.io.IOException;
import java.util.List;
import journal.SecurityConfig.IsFcp;
import journal.api.json.CorrectionJson;
import journal.api.json.JournalNoteJson;
import journal.api.json.Names;
import journal.api.json.OverviewImageJson;
import journal.function.AccessControl;
import journal.function.FileStorage;
import journal.function.JournalAdministration;
import journal.model.FileReference;
import journal.model.JournalField;
import journal.model.View;
import journal.model.foot.Foot;
import journal.model.foot.OverviewImage;
import journal.model.journal.JournalNote;
import journal.model.organisation.UserAccount;
import journal.repository.JournalNoteRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.unit.DataSize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

/** Editing, image uploads, text composition, approval, discarding, and corrections for a journal note. */
@RestController
@RequestMapping("/api/journal-notes/{noteId}")
@Transactional(readOnly = true)
@IsFcp
public class JournalNoteController {

	/** A correction: {@code field} is e.g. {@code "treatmentPlan"} and {@code text} is the new text. */
	public record CorrectionRequest(String field, String text) {}

	/** The new text of one field in a draft. */
	public record DraftTextRequest(String field, String text) {}

	private final JournalNoteRepository notes;
	private final JournalAdministration journalAdministration;
	private final AccessControl accessControl;
	private final FileStorage fileStorage;
	private final DataSize maxImageSize;

	public JournalNoteController(
			JournalNoteRepository notes,
			JournalAdministration journalAdministration,
			AccessControl accessControl,
			FileStorage fileStorage,
			@Value("${journal.max-image-size}") DataSize maxImageSize) {
		this.notes = notes;
		this.journalAdministration = journalAdministration;
		this.accessControl = accessControl;
		this.fileStorage = fileStorage;
		this.maxImageSize = maxImageSize;
	}

	/** Corrects an approved note. The previous text is kept. */
	@PostMapping("/corrections")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	@Transactional
	public void correct(
			@PathVariable long noteId,
			@RequestBody CorrectionRequest request,
			@AuthenticationPrincipal UserAccount.UserData userData) {
		if (request.text() == null) {
			throw new IllegalArgumentException("text is required");
		}
		journalAdministration.correctJournalNote(
				find(noteId),
				Names.parse(JournalField.class, request.field()),
				request.text(),
				accessControl.currentPractitioner(userData));
	}

	/** The note's corrections, oldest first. */
	@GetMapping("/corrections")
	public List<CorrectionJson> corrections(@PathVariable long noteId) {
		return journalAdministration.getJournalNoteCorrections(find(noteId)).stream()
				.map(CorrectionJson::of)
				.toList();
	}

	/** Saves the text of one field in a draft. */
	@PatchMapping("/text")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	@Transactional
	public void editDraftText(@PathVariable long noteId, @RequestBody DraftTextRequest request) {
		if (request.text() == null) {
			throw new IllegalArgumentException("text is required");
		}
		journalAdministration.editDraftText(
				find(noteId), Names.parse(JournalField.class, request.field()), request.text());
	}

	/**
	 * Uploads the photo of one foot from one view, or removes it if no file is sent.
	 *
	 * @throws IllegalArgumentException if the file is empty, too large or not a PNG or JPEG, answered with 400
	 * @throws ResponseStatusException with 409 if the note is approved, or 404 if the foot is not the patient's
	 */
	@PostMapping(value = "/images/{footId}/{view}", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
	@Transactional
	public OverviewImageJson uploadPrimaryImage(
			@PathVariable long noteId,
			@PathVariable long footId,
			@PathVariable String view,
			@RequestParam(value = "file", required = false) MultipartFile file)
			throws IOException {

		JournalNote note = find(noteId);

		if (!note.isDraft()) {
			throw new ResponseStatusException(HttpStatus.CONFLICT, "Only draft journal notes can be edited");
		}
		Foot foot = note.getPatient().getFeet().stream()
				.filter(f -> f.getId().equals(footId))
				.findFirst()
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Foot registration not found"));
		View imageView = Names.parse(View.class, view);

		FileReference reference = null;
		if (file != null) {
			if (file.isEmpty()) {
				throw new IllegalArgumentException("Image file is required");
			}
			if (file.getSize() > maxImageSize.toBytes()) {
				throw new IllegalArgumentException("Image file is too large");
			}
			reference = fileStorage.saveImage("overview-images", file.getBytes());
		}

		OverviewImage image = journalAdministration.uploadPrimaryImage(note, foot, imageView, reference);

		return OverviewImageJson.of(image);
	}

	/** Writes the findings into the note's text, so the practitioner can edit it before approving. */
	@PostMapping("/compose")
	@Transactional
	public JournalNoteJson compose(@PathVariable long noteId) {
		JournalNote note = find(noteId);
		journalAdministration.composeJournalText(note);
		return JournalNoteJson.of(note);
	}

	/** Approves the note, which locks it. */
	@PostMapping("/approve")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	@Transactional
	public void approve(@PathVariable long noteId) {
		journalAdministration.approveJournalNote(find(noteId));
	}

	/** Deletes the draft. An approved note cannot be deleted this way and is answered with 409. */
	@DeleteMapping
	@ResponseStatus(HttpStatus.NO_CONTENT)
	@Transactional
	public void discard(@PathVariable long noteId) {
		journalAdministration.discardDraft(find(noteId));
	}

	/** Loads the note and checks that its patient belongs to the user's clinic. */
	private JournalNote find(long id) {
		JournalNote note = notes.findById(id)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Journal note not found"));
		accessControl.checkAccess(note.getPatient().getClinic());
		return note;
	}
}
