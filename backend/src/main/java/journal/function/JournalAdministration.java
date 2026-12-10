package journal.function;

import java.util.ArrayList;
import java.util.List;
import java.util.Objects;
import journal.api.export.Texts;
import journal.model.FileReference;
import journal.model.JournalField;
import journal.model.Language;
import journal.model.View;
import journal.model.finding.Finding;
import journal.model.finding.FindingRegistration;
import journal.model.foot.Foot;
import journal.model.foot.OverviewImage;
import journal.model.journal.Correction;
import journal.model.journal.JournalNote;
import journal.model.journal.JournalPeriod;
import journal.model.organisation.FootCarePractitioner;
import journal.model.organisation.Patient;
import journal.repository.FindingRegistrationRepository;
import journal.repository.FindingRepository;
import journal.repository.JournalNoteRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Manages journal notes: creating drafts, saving text and overview images, composing text from
 * findings, and approving or discarding notes.
 */
@Service
public class JournalAdministration {

	private final JournalNoteRepository journalNoteRepository;
	private final FindingRepository findings;
	private final FindingRegistrationRepository registrations;
	private final Texts texts;
	private final FileStorage fileStorage;

	public JournalAdministration(
			JournalNoteRepository journalNoteRepository,
			FindingRepository findings,
			FindingRegistrationRepository registrations,
			Texts texts,
			FileStorage fileStorage) {
		this.journalNoteRepository = journalNoteRepository;
		this.findings = findings;
		this.registrations = registrations;
		this.texts = texts;
		this.fileStorage = fileStorage;
	}

	/**
	 * Continues the practitioner's existing draft for the patient if there is one, so leaving the
	 * flow and starting again does not leave empty drafts behind in the journal.
	 */
	@Transactional
	public JournalNote createJournalNote(Patient patient, FootCarePractitioner author) {
		return patient.getJournalHistory().stream()
				.filter(note -> note.isDraft() && note.getAuthor().getId().equals(author.getId()))
				.findFirst()
				.orElseGet(() -> journalNoteRepository.save(patient.createJournalNote(author)));
	}

	/** Saves the text of one field (subjective, objective, or treatment plan) in the draft. */
	@Transactional
	public void editDraftText(JournalNote note, JournalField field, String text) {
		note.editDraftText(field, text);
	}

	/**
	 * Replaces or clears the photo for one foot and view in the draft, deleting any replaced file
	 * from storage once the transaction commits.
	 */
	@Transactional
	public OverviewImage uploadPrimaryImage(JournalNote note, Foot foot, View view, FileReference file) {
		FileReference previous = note.getOverviewImages().stream()
				.filter(i -> (i.getFoot() == foot
								|| (i.getFoot() != null
										&& foot != null
										&& foot.getId() != null
										&& foot.getId().equals(i.getFoot().getId())))
						&& i.getView() == view)
				.map(OverviewImage::getPhoto)
				.filter(Objects::nonNull)
				.findFirst()
				.orElse(null);
		OverviewImage image = note.addOverviewImage(foot, view, file);
		journalNoteRepository.saveAndFlush(note);
		if (previous != null && !previous.equals(file)) {
			fileStorage.delete(previous);
		}
		return image;
	}

	/** Writes the findings' descriptions into the objective text and the treatment plan. */
	@Transactional
	public void composeJournalText(JournalNote note) {
		Language language = Objects.requireNonNullElse(note.getPatient().getConsentLanguage(), Language.DA);
		note.composeText(texts.get(language, "journalText.resolved"));
	}

	/** Approves and locks the note. */
	@Transactional
	public void approveJournalNote(JournalNote note) {
		note.approve();
	}

	/**
	 * Deletes the draft together with its images and any findings first registered in it. Earlier
	 * findings are kept, and stored image files are removed once the transaction commits.
	 */
	@Transactional
	public void discardDraft(JournalNote note) {
		if (!note.isDraft()) {
			throw new IllegalStateException("Only a draft can be discarded.");
		}
		List<FileReference> files = new ArrayList<>();
		for (OverviewImage image : note.getOverviewImages()) {
			if (image.getPhoto() != null) {
				files.add(image.getPhoto());
			}
		}
		for (FindingRegistration registration : new ArrayList<>(note.getRegistrations())) {
			registration.getCloseUps().forEach(c -> files.add(c.getFile()));
			Finding finding = registration.getFinding();
			boolean empty = finding.unregister(registration);
			registrations.delete(registration);
			if (empty) {
				findings.delete(finding);
			}
		}
		journalNoteRepository.delete(note);
		files.forEach(fileStorage::delete);
	}

	@Transactional
	public void correctJournalNote(JournalNote note, JournalField field, String text, FootCarePractitioner author) {
		note.correct(field, text, author);
	}

	@Transactional(readOnly = true)
	public List<JournalNote> getJournalHistory(Patient patient) {
		return patient.getJournalHistory();
	}

	@Transactional(readOnly = true)
	public List<JournalNote> getCombinedJournal(Patient patient, JournalField field, JournalPeriod period) {
		return patient.getCombinedJournal(field, period);
	}

	@Transactional(readOnly = true)
	public List<Correction> getJournalNoteCorrections(JournalNote note) {
		return note.getCorrections();
	}
}
