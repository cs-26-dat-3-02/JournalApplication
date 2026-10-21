package journal.model.journal;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import journal.model.FileReference;
import journal.model.JournalField;
import journal.model.View;
import journal.model.finding.FindingRegistration;
import journal.model.foot.Foot;
import journal.model.foot.OverviewImage;
import journal.model.organisation.FootCarePractitioner;

public class JournalNote {

	public enum State {
		DRAFT,
		APPROVED
	}

	public enum Title {
		FIRST_CONSULTATION,
		FOLLOW_UP
	}

	private State state;
	private LocalDate createdDate;
	private LocalDateTime approvedDate;
	private LocalDateTime lastSaved;
	private String subjective;
	private String objective;
	private String treatmentPlan;
	private FootCarePractitioner author;
	private List<Correction> corrections;
	private List<OverviewImage> overviewImages;
	private List<FindingRegistration> registrations;

	public boolean isDraft() {
		throw new UnsupportedOperationException("Not implemented");
	}

	public void editDraftText(JournalField field, String text) {
		throw new UnsupportedOperationException("Not implemented");
	}

	public OverviewImage addOverviewImage(Foot foot, View view, FileReference file) {
		throw new UnsupportedOperationException("Not implemented");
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
}
