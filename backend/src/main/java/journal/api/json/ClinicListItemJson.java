package journal.api.json;

import journal.model.organisation.ClinicListItem;

/** One row in the system administrator's list of clinics, as the frontend gets it. */
public record ClinicListItemJson(
		Long id,
		String name,
		String address,
		String phone,
		String adminName,
		long userCount,
		int retentionPeriod,
		String state) {

	public static ClinicListItemJson of(ClinicListItem item) {
		return new ClinicListItemJson(
				item.id(),
				item.name(),
				item.address(),
				item.phone(),
				item.adminName(),
				item.userCount(),
				item.retentionYears(),
				Names.of(item.state()));
	}
}
