package journal.model.organisation;

/** A patient's master data as submitted. A field that is {@code null} is left unchanged. */
public record PatientData(PersonData person, String occupation, String naturalRemedies, String other) {}
