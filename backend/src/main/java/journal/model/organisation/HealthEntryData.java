package journal.model.organisation;

/** A health entry as the practitioner submits it. {@code id} is {@code null} for a new entry. */
public record HealthEntryData(
		Long id, HealthEntry.Category category, String name, String description, boolean important) {}
