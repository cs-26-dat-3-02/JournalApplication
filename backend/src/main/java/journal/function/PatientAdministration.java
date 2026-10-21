package journal.function;

import java.util.List;
import java.util.Set;
import journal.model.FileReference;
import journal.model.Language;
import journal.model.organisation.Clinic;
import journal.model.organisation.HealthEntry;
import journal.model.organisation.Patient;
import journal.model.organisation.PatientData;
import journal.model.organisation.PatientFilter;
import journal.model.organisation.PatientOverview;
import org.springframework.stereotype.Service;

@Service
public class PatientAdministration {

	private final AccessControl accessControl;

	public PatientAdministration(AccessControl accessControl) {
		this.accessControl = accessControl;
	}

	public Patient createPatient(Clinic clinic, String name, String phone, String description) {
		throw new UnsupportedOperationException("Not implemented");
	}

	public void registerConsent(Patient patient, FileReference signature, Language language, PatientData data) {
		throw new UnsupportedOperationException("Not implemented");
	}

	public void updateMasterData(Patient patient, PatientData data) {
		throw new UnsupportedOperationException("Not implemented");
	}

	public void updatePatientHealthData(Patient patient, List<HealthEntry> entries) {
		throw new UnsupportedOperationException("Not implemented");
	}

	public List<Patient> searchPatient(Clinic clinic, String query, PatientFilter filter) {
		throw new UnsupportedOperationException("Not implemented");
	}

	public PatientOverview getPatientOverview(Patient patient) {
		throw new UnsupportedOperationException("Not implemented");
	}

	public FileReference exportPersonalData(Patient patient, Set<ExportContent> contents, ExportFormat format) {
		throw new UnsupportedOperationException("Not implemented");
	}

	public void withdrawConsent(Patient patient) {
		throw new UnsupportedOperationException("Not implemented");
	}

	public void deletePatient(Patient patient, boolean requestedByPatient) {
		throw new UnsupportedOperationException("Not implemented");
	}
}
