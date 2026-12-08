package journal.model.organisation;

/** One row in the system administrator's list of clinics. */
public record ClinicListItem(
		Long id,
		String name,
		String address,
		String phone,
		String adminName,
		long userCount,
		int retentionYears,
		Clinic.State state) {}
