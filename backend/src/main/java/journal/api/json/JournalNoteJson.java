package journal.api.json;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import journal.model.JournalField;
import journal.model.journal.JournalNote;

/**
 * A journal note as the frontend reads it. {@code lastSaved} falls back to the approval time for
 * notes that were approved without being saved as a draft first.
 */
public record JournalNoteJson(
		Long id,
		String state,
		String title,
		LocalDate createdDate,
		LocalDateTime approvedDate,
		LocalDateTime lastSaved,
		String subjective,
		String objective,
		String treatmentPlan,
		AuthorJson author,
		List<OverviewImageJson> overviewImages,
		List<FindingRegistrationJson> registrations,
		List<CorrectionJson> corrections) {

	public static JournalNoteJson of(JournalNote n) {
		return new JournalNoteJson(
				n.getId(),
				Names.of(n.getState()),
				Names.of(n.title()),
				n.getCreatedDate(),
				n.getApprovedDate(),
				n.getLastSaved() != null ? n.getLastSaved() : n.getApprovedDate(),
				n.getText(JournalField.SUBJECTIVE),
				n.getText(JournalField.OBJECTIVE),
				n.getText(JournalField.TREATMENT_PLAN),
				AuthorJson.of(n.getAuthor()),
				n.getOverviewImages().stream().map(OverviewImageJson::of).toList(),
				n.getRegistrations().stream().map(FindingRegistrationJson::of).toList(),
				n.getCorrections().stream().map(CorrectionJson::of).toList());
	}
}
