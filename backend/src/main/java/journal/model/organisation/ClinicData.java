package journal.model.organisation;

import journal.model.FileReference;

public record ClinicData(String name, String address, String phone, FileReference logo) {}
