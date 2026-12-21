package journal.api.json;

import java.util.List;
import journal.model.organisation.PatientOverview;

/** Everything the patient overview shows, collected in one answer so the app only makes one request. */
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
