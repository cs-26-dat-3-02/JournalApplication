package journal.model.organisation;

import journal.model.FileReference;

/** A clinic's details as submitted when it is created or edited. */
public record ClinicData(String name, String address, String phone, FileReference logo) {}
