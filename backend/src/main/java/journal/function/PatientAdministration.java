package journal.function;

import java.util.List;
import util.Sanitize;

import journal.model.FileReference;
import journal.model.Language;
import journal.model.organisation.Clinic;
import journal.model.organisation.HealthEntryData;
import journal.model.organisation.Patient;
import journal.model.organisation.PatientData;
import journal.model.organisation.PatientFilter;
import journal.model.organisation.PatientOverview;
import journal.repository.PatientRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** The application functions for patients. */
@Service
public class PatientAdministration {

	private final PatientRepository patientRepository;
	private final AccessControl accessControl;
	private final FileStorage fileStorage;

	public PatientAdministration(
			AccessControl accessControl, PatientRepository patientRepository, FileStorage fileStorage) {
		this.accessControl = accessControl;
		this.patientRepository = patientRepository;
		this.fileStorage = fileStorage;
	}

	/**
	 * Creates a patient without consent, with only what "Opret patient" asks for. The id is set by
	 * the database when the patient is saved.
	 *
	 * @throws IllegalArgumentException if a name or the phone is missing or not valid
	 */
	@Transactional
	public Patient createPatient(Clinic clinic, String firstName, String lastName, String phone, String description) {
		if (firstName == null || lastName == null || phone == null) {
			throw new IllegalArgumentException("A patient needs a first name, a last name and a phone number");
		}
		String text = description == null ? "" : description;
		if (!Sanitize.sanitizeName(firstName.trim())
				|| !Sanitize.sanitizeName(lastName.trim())
				|| !Sanitize.sanitizePhone(phone.trim())
				|| !Sanitize.sanitizeBigtext(text)) {
			throw new IllegalArgumentException("Name, phone or description does not comply with sanitization");
		}
		return patientRepository.save(new Patient(clinic, firstName.trim(), lastName.trim(), phone.trim(), text));
	}

	/**
	 * Saves the patient's signature and the master data given with the consent, and makes the
	 * patient active. A signature from an earlier consent is deleted.
	 *
	 * @param signature the signature drawn on the tablet, as a PNG or JPEG image
	 * @throws IllegalArgumentException if the language or data is missing, or the signature is not an image
	 */
	@Transactional
	public void registerConsent(Patient patient, byte[] signature, Language language, PatientData data) {
		if (language == null || data == null || data.person() == null) {
			throw new IllegalArgumentException("A consent needs a language and the patient's data");
		}
		FileReference previous = patient.getConsentSignature();
		patient.registerConsent(fileStorage.saveImage("consents", signature), language, data);
		if (previous != null) {
			fileStorage.delete(previous);
		}
	}

	public void updateMasterData(Patient patient, PatientData data) {
		if (Sanitize.sanitizePatientData(data))
			throw new IllegalArgumentException("PatientData does not comply with sanitization");

		var trimmedData = new PatientData(data.person(), data.occupation().trim(), data.naturalRemedies().trim(),
				data.other().trim());
		var updatedPatient = new Patient(patient);
		updatedPatient.updateMasterData(trimmedData);
		patientRepository.save(updatedPatient);
		return;
	}

	@Transactional
	public void updatePatientHealthData(Patient patient, List<HealthEntryData> entries) {
		for (HealthEntryData entry : entries) {
			if (entry.category() == null || entry.name() == null || entry.name().isBlank()) {
				throw new IllegalArgumentException("A health entry needs a category and a name");
			}
		}
		patient.updateHealthData(entries);
	}

	public List<Patient> searchPatient(Clinic clinic, String query, PatientFilter filter) {
		// TODO: #23 (overview)
		throw new UnsupportedOperationException("Not implemented");
	}

	@Transactional(readOnly = true)
	public PatientOverview getPatientOverview(Patient patient) {
		return patient.getOverview();
	}

	/**
	 * Removes the consent and the data that needs it, and deletes the signature once the transaction
	 * commits.
	 */
	@Transactional
	public void withdrawConsent(Patient patient) {
		FileReference signature = patient.getConsentSignature();
		patient.withdrawConsent();
		if (signature != null) {
			fileStorage.delete(signature);
		}
	}

	public void deletePatient(Patient patient, boolean requestedByPatient) {
		// TODO: #28 (patient-rediger)
		throw new UnsupportedOperationException("Not implemented");
	}
}
