package journal.api.json;

import java.time.LocalDate;
import java.util.List;
import journal.model.organisation.Patient;

/**
 * A patient's master data, consent and health data, without the journal.
 *
 * <p>{@code lastActivity} is calculated, see {@link Patient#lastActivity}.
 */
public record PatientJson(
		Long id,
		String firstName,
		String lastName,
		String phone,
		String email,
		String address,
		LocalDate dateOfBirth,
		String state,
		LocalDate createdDate,
		String shortDescription,
		String occupation,
		String naturalRemedies,
		String other,
		LocalDate consentDate,
		String consentSignature,
		String consentLanguage,
		LocalDate lastActivity,
		LocalDate healthUpdatedDate,
		List<HealthEntryJson> healthEntries,
		List<FootJson> feet) {

	public static PatientJson of(Patient p) {
		return new PatientJson(
				p.getId(),
				p.getFirstName(),
				Names.text(p.getLastName()),
				Names.text(p.getPhone()),
				Names.text(p.getEmail()),
				Names.text(p.getAddress()),
				p.getDateOfBirth(),
				Names.of(p.getState()),
				p.getCreatedDate(),
				Names.text(p.getShortDescription()),
				Names.text(p.getOccupation()),
				Names.text(p.getNaturalRemedies()),
				Names.text(p.getOther()),
				p.getConsentDate(),
				Names.path(p.getConsentSignature()),
				Names.of(p.getConsentLanguage()),
				p.lastActivity(),
				p.getHealthUpdatedDate(),
				p.getHealthEntries().stream().map(HealthEntryJson::of).toList(),
				p.getFeet().stream().map(FootJson::of).toList());
	}
}
