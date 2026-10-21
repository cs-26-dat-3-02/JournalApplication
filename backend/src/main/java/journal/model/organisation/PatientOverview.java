package journal.model.organisation;

import java.util.List;
import journal.model.finding.Finding;
import journal.model.journal.JournalNote;

public record PatientOverview(
		Patient patient,
		List<HealthEntry> importantEntries,
		List<Finding> activeFindings,
		List<JournalNote> journalHistory) {}
