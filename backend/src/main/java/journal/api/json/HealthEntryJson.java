package journal.api.json;

import journal.model.organisation.HealthEntry;

/** An allergy, diagnosis or medication. Important ones are highlighted on the patient overview. */
public record HealthEntryJson(Long id, String category, String name, String description, boolean important) {

	public static HealthEntryJson of(HealthEntry e) {
		return new HealthEntryJson(
				e.getId(), Names.of(e.getCategory()), e.getName(), Names.text(e.getDescription()), e.isImportant());
	}
}
