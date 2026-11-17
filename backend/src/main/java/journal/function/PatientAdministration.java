package journal.function;

import java.util.List;
import util.Sanitize;

import java.util.Set;
import journal.model.FileReference;
import journal.model.Language;
import journal.model.organisation.Clinic;
import journal.model.organisation.HealthEntry;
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

	public PatientAdministration(AccessControl accessControl, PatientRepository patientRepository) {
		this.accessControl = accessControl;
		this.patientRepository = patientRepository;
	}

	public Patient createPatient(Clinic clinic, String name, String phone, String description) {
		name = Sanitize.sanitizeName(name);
		phone = Sanitize.sanitizePhone(phone);
		description = Sanitize.sanitizeBigtext(description);

		// does this make the new id
		var newPatient = new Patient(clinic, name, phone, description);
		patientRepository.save(newPatient);

		return patientRepository.getReferenceById(newPatient.getId());
	}

	public void registerConsent(Patient patient, FileReference signature, Language language, PatientData data) {
		var sanitizedData = Sanitize.sanitizePatientData(data);

		var consentedPatient = new Patient(patient);
		consentedPatient.registerConsent(signature, language, sanitizedData);
		patientRepository.save(consentedPatient);
		return;
	}

	public void updateMasterData(Patient patient, PatientData data) {
		var sanitizedData = Sanitize.sanitizePatientData(data);

		var updatedPatient = new Patient(patient);
		updatedPatient.updateMasterData(sanitizedData);
		patientRepository.save(updatedPatient);
		return;
	}

	public void updatePatientHealthData(Patient patient, List<HealthEntry> entries) {
		// TODO: sanitize data

		var updatedPatient = new Patient(patient);
		updatedPatient.updateHealthData(entries);
		patientRepository.save(updatedPatient);
		return;
	}

	public List<Patient> searchPatient(Clinic clinic, String query, PatientFilter filter) {
		// TODO: #23 (overview)
		throw new UnsupportedOperationException("Not implemented");
	}

	@Transactional(readOnly = true)
	public PatientOverview getPatientOverview(Patient patient) {
		return patient.getOverview();
	}

	public FileReference exportPersonalData(Patient patient, Set<ExportContent> contents, ExportFormat format) {
		// TODO: #28 (patient-rediger)
		throw new UnsupportedOperationException("Not implemented");
	}

	public void withdrawConsent(Patient patient) {
		var consentedPatient = new Patient(patient);
		consentedPatient.registerConsent(null, null, null);
		patientRepository.save(consentedPatient);
	}

	public void deletePatient(Patient patient, boolean requestedByPatient) {
		// TODO: #28 (patient-rediger)
		throw new UnsupportedOperationException("Not implemented");
	}
}
