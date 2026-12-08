package journal.function;

import java.util.List;
import util.Sanitize;

import java.util.Set;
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

	public PatientAdministration(AccessControl accessControl, PatientRepository patientRepository) {
		this.accessControl = accessControl;
		this.patientRepository = patientRepository;
	}

	public Patient createPatient(Clinic clinic, String name, String phone, String description) {
		if (!Sanitize.sanitizeName(name) || !Sanitize.sanitizePhone(phone) || !Sanitize.sanitizeBigtext(description))
			throw new IllegalArgumentException("Phone, Name, or Desciption does not comply with sanitization");

		var newPatient = new Patient(clinic, name, phone, description);
		patientRepository.save(newPatient);

		return patientRepository.getReferenceById(newPatient.getId());
	}

	@Transactional
	public void registerConsent(Patient patient, FileReference signature, Language language, PatientData data) {
		if (!Sanitize.sanitizePatientData(data))
			throw new IllegalArgumentException("PatientData does not comply with sanitization");

		var trimmedData = new PatientData(data.person(),
				data.occupation() != null ? data.occupation().trim() : null,
				data.naturalRemedies() != null ? data.naturalRemedies().trim() : null,
				data.other() != null ? data.other().trim() : null);

		patient.registerConsent(signature, language, trimmedData);

		// Hibernate makes sure that the entry in the database gets updated

		return;
	}

	@Transactional
	public void updateMasterData(Patient patient, PatientData data) {
		if (!Sanitize.sanitizePatientData(data))
			throw new IllegalArgumentException("PatientData does not comply with sanitization");

		var trimmedData = new PatientData(data.person(),
				data.occupation() != null ? data.occupation().trim() : null,
				data.naturalRemedies() != null ? data.naturalRemedies().trim() : null,
				data.other() != null ? data.other().trim() : null);

		patient.updateMasterData(trimmedData);

		// Hibernate makes sure that the entry in the database gets updated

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

	public FileReference exportPersonalData(Patient patient, Set<ExportContent> contents, ExportFormat format) {
		// TODO: #28 (patient-rediger)
		throw new UnsupportedOperationException("Not implemented");
	}

	public void withdrawConsent(Patient patient) {
		patient.withdrawConsent();
		// Hibernate makes sure that the entry in the database gets updated
	}

	public void deletePatient(Patient patient, boolean requestedByPatient) {
		// TODO: #28 (patient-rediger)
		throw new UnsupportedOperationException("Not implemented");
	}
}
