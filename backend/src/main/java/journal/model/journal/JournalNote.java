package journal.model.journal;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToMany;
import jakarta.persistence.CascadeType;
import jakarta.persistence.CollectionTable;
import journal.model.FileReference;
import journal.model.JournalField;
import journal.model.View;
import journal.model.finding.FindingRegistration;
import journal.model.foot.Foot;
import journal.model.foot.OverviewImage;
import journal.model.organisation.FootCarePractitioner;

@Entity 
public class JournalNote {

	public enum State {
		DRAFT,
		APPROVED
	}

	public enum Title {
		FIRST_CONSULTATION,
		FOLLOW_UP
	}

	protected JournalNote(){}

	@OneToMany(cascade = CascadeType.ALL, orphanRemoval = true )
	@JoinColumn(name = "journal_note_id", nullable = false)

	private State state;
	private LocalDate createdDate;
	private LocalDateTime approvedDate;
	private LocalDateTime lastSaved;
	private String subjective;
	private String objective;
	private String treatmentPlan;
	private FootCarePractitioner author;
	private List<Correction> corrections;
	private List<OverviewImage> overviewImages = new ArrayList<>();
	private List<FindingRegistration> registrations;

	public JournalNote(FootCarePractitioner author) {
		this.author = author;
		this.state = State.DRAFT;
		this.createdDate = LocalDate.now();
		
		this.corrections = new ArrayList<>();
		this.overviewImages = new ArrayList<>();
		this.registrations = new ArrayList<>();

	}

	public boolean isDraft() {
		throw new UnsupportedOperationException("Not implemented");
	}

	public void editDraftText(JournalField field, String text) {
		throw new UnsupportedOperationException("Not implemented");
	}

	public OverviewImage addOverviewImage(Foot foot, View view, FileReference file) {
		OverviewImage image = new OverviewImage(foot, view, file);
		overviewImages.add(image);
		return image;
	}

	public void addRegistration(FindingRegistration registration) {
		throw new UnsupportedOperationException("Not implemented");
	}

	public void removeRegistration(FindingRegistration registration) {
		throw new UnsupportedOperationException("Not implemented");
	}

	public void composeText() {
		throw new UnsupportedOperationException("Not implemented");
	}

	public void approve() {
		throw new UnsupportedOperationException("Not implemented");
	}

	public void correct(JournalField field, String text, FootCarePractitioner author) {
		throw new UnsupportedOperationException("Not implemented");
	}

	public List<Correction> getCorrections() {
		throw new UnsupportedOperationException("Not implemented");
	}

	public Title title() {
		throw new UnsupportedOperationException("Not implemented");
	}
	public State getState() {
		return state;
	}
	public FootCarePractitioner getAuthor() {
		return author;
	}
	public List<OverviewImage> getOverviewImages() {
		return overviewImages;
	}
}
