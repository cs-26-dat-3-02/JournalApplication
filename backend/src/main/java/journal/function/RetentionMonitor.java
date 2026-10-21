package journal.function;

import journal.model.organisation.Patient;
import org.springframework.stereotype.Service;

@Service
public class RetentionMonitor {

	private final PatientAdministration patientAdministration;

	public RetentionMonitor(PatientAdministration patientAdministration) {
		this.patientAdministration = patientAdministration;
	}

	public void run() {
		throw new UnsupportedOperationException("Not implemented");
	}

	public void dataRetentionPeriodEnded(Patient patient) {
		throw new UnsupportedOperationException("Not implemented");
	}

	public void pendingConsentExpired(Patient patient) {
		throw new UnsupportedOperationException("Not implemented");
	}
}
