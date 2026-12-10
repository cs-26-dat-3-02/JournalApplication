package journal.api.json;

import java.util.List;
import journal.model.organisation.PatientOverview;

public record PatientOverviewJson(
		PatientJson patient,
		String consentWording,
		List<HealthEntryJson> importantEntries,
		List<FindingJson> activeFindings,
		List<JournalNoteJson> journalHistory) {

	public static PatientOverviewJson of(PatientOverview o) {
		return new PatientOverviewJson(
				PatientJson.of(o.patient()),
				o.patient().getConsentWording(),
				o.importantEntries().stream().map(HealthEntryJson::of).toList(),
				o.activeFindings().stream().map(FindingJson::of).toList(),
				o.journalHistory().stream().map(JournalNoteJson::of).toList());
	}
}
