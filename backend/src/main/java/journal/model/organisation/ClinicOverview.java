package journal.model.organisation;

/** A clinic's own details. {@code retentionPeriod} is in years. */
public record ClinicOverview(String name, String address, String phone, int retentionPeriod) {}
