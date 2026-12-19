package journal.api.json;

import journal.model.organisation.ClinicOverview;

/** A clinic's own details. {@code retentionPeriod} is in years. */
public record ClinicOverviewJson(String name, String address, String phone, int retentionPeriod) {
	public static ClinicOverviewJson of(ClinicOverview o) {
		return new ClinicOverviewJson(o.name(), o.address(), o.phone(), o.retentionPeriod());
	}
}
