package journal.api.json;

/** What the frontend sends from the "Rediger klinik" dialog. */
public record UpdateClinicRequest(String name, String address, String phone, int retentionPeriod) {}
