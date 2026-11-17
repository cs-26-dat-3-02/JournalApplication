package journal.model.journal;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import journal.model.FileReference;
import journal.model.JournalField;
import journal.model.View;
import journal.model.finding.Finding;
import journal.model.finding.FindingRegistration;
import journal.model.foot.Foot;
import journal.model.foot.OverviewImage;
import journal.model.organisation.FootCarePractitioner;
import journal.model.organisation.Patient;

/** The note from one consultation. While it is a draft, its text and images can change.
    Once it is approved the content is locked and can only be corrected. **/
public class JournalNote {

	public enum State {
		DRAFT,
		APPROVED
	}

	public enum Title {
		FIRST_CONSULTATION,
		FOLLOW_UP
	}

	private State state = State.DRAFT;
	private LocalDate createdDate = LocalDate.now();
	// Null until the note is approved.
	private LocalDateTime approvedDate;
	// Shown as "Gemt automatisk" and updated by every change to the draft.
	private LocalDateTime lastSaved = LocalDateTime.now();
	private String subjective = "";
	private String objective = "";
	private String treatmentPlan = "";
	private final Patient patient;
	private final FootCarePractitioner author;
	// Changes made after approval (not built yet).
	private final List<Correction> corrections = new ArrayList<>();
	private final List<OverviewImage> overviewImages = new ArrayList<>();
	private final List<FindingRegistration> registrations = new ArrayList<>();

	public JournalNote(Patient patient, FootCarePractitioner author) {
		this.patient = patient;
		this.author = author;
	};

	public boolean isDraft() {
		return state == State.DRAFT;
	}

	/* Text edits overwrite the text. Only the time of the last save is kept. */
	public void editDraftText(JournalField field, String text) {
		requireDraft();
		// Missing text is stored as an empty string, so the texts are never null.
		String value = text == null ? "" : text;
		switch (field) {
			case SUBJECTIVE -> subjective = value;
			case OBJECTIVE -> objective = value;
			case TREATMENT_PLAN -> treatmentPlan = value;
		}
		lastSaved = LocalDateTime.now();
	}

	/* One overview image per foot and view. If the note already has one, its photo is replaced. */
	public OverviewImage addOverviewImage(Foot foot, View view, FileReference file) {
		requireDraft();
		for (OverviewImage existing : overviewImages) {
			if (existing.getFoot() == foot && existing.getView() == view) {
				existing.replacePhoto(file);
				lastSaved = LocalDateTime.now();
				return existing;
			}
		}
		OverviewImage image = new OverviewImage(this, foot, view, file);
		overviewImages.add(image);
		lastSaved = LocalDateTime.now();
		return image;
	}

	/* Adds a registration and tells it which note it belongs to. */
	public void addRegistration(FindingRegistration registration) {
		requireDraft();
		registrations.add(registration);
		registration.attachTo(this);
		lastSaved = LocalDateTime.now();
	}

	/* Removes a registration from the draft. A finding not registered in draft is removed from its foot 
	   together with its registration. Findings from earlier notes are kept. */
	public void removeRegistration(FindingRegistration registration) {
		requireDraft();
		if (!registrations.remove(registration)) {
			throw new IllegalArgumentException("This registration does not belong to this note");
		}
		Finding finding = registration.getFinding();
		finding.removeRegistration(registration);
		// No registration left means the finding only existed in this draft.
		if (finding.getHistory().isEmpty()) {
			registration.getMarkedOn().getFoot().removeFinding(finding);
		}
		lastSaved = LocalDateTime.now();
	}

	/* Collects descriptions of findings into the objective text and treatment plan.
	   Registrations are in order they were made. Text the practitioner wrote directly is kept,
	   and lines that are already there are skipped. */
	public void composeText() {
		requireDraft();
		for (FindingRegistration registration : registrations) {
			String name = registration.getFinding().getSymbolType().getName();
			String placement = registration.getFinding().getPlacement();
			if (!registration.getObjective().isBlank()) {
				// "Name, placement" when a placement is written, otherwise only the name.
				String where = placement.isBlank() ? name : name + ", " + placement;
				objective = appendLine(objective, "- " + name + ": " + registration.getTreatmentPlan());
			}
			if (!registration.getTreatmentPlan().isBlank()) {
				treatmentPlan = appendLine(treatmentPlan, "- " + name + ": " + registration.getTreatmentPlan());
			}
		}
		lastSaved = LocalDateTime.now();
	}

	/* After this is called, the content is locked up. */
	public void approve() {
		requireDraft();
		approvedDate = LocalDateTime.now();
		lastSaved = approvedDate;
		state = State.APPROVED;
	}

	public void correct(JournalField field, String text, FootCarePractitioner author) {
		throw new UnsupportedOperationException("Not implemented");
	}

	public List<Correction> getCorrections() {
		throw new UnsupportedOperationException("Not implemented");
	}

	/* The first consultation, unless patient already has an approved note. */
	public Title title() {
		return patient.hasApprovedNoteOtherThan(this) ? Title.FOLLOW_UP : Title.FIRST_CONSULTATION;
	}

	public Patient getPatient() {
		return patient;
	}

	public State getState() {
		return state;
	}

	public LocalDate getCreatedDate() {
		return createdDate;
	}

	public LocalDateTime getApprovedDate() {
		return approvedDate;
	}

	public LocalDateTime getLastSaved() {
		return lastSaved;
	}

	public String getSubjective() {
		return subjective;
	}

	public String getObjective() {
		return objective;
	}

	public String getTreatmentPlan() {
		return treatmentPlan;
	}

	public FootCarePractitioner getAuthor() {
		return author;
	}

	public List<OverviewImage> getOverviewImages() {
		return List.copyOf(overviewImages);
	}

	public List<FindingRegistration> getRegistrations() {
		return List.copyOf(registrations);
	}

	/* Adds a line to a text, unless the exact line is already in it. */
	public static String appendLine(String text, String line) {
		if (text.contains(line)) {
			return text;
		}
		return text.isEmpty() ? line : text + "\n" + line;
	}

	private void requireDraft() {
		if (!isDraft()) {
			throw new IllegalStateException("The note is approved and can only be corrected");
		}
	}
}
