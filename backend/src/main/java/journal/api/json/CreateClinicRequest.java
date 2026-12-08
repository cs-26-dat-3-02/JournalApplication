package journal.api.json;

/** What the frontend sends from the "Opret klinik" dialog. */
public record CreateClinicRequest(
		String name,
		String address,
		String phone,
		int retentionPeriod,
		String adminFirstName,
		String adminLastName,
		String adminEmail,
		String adminPassword) {}
