package journal.function;

import journal.model.organisation.Patient;
import org.springframework.stereotype.Service;

/**
 * Planned: deletes patients when the clinic's retention period has ended, or when consent was never given.
 *
 * <p>Not implemented. The calculation it needs exists in {@link
 * journal.model.organisation.Clinic#isExpired} and {@link Patient#lastActivity}.
 */
@Service
public class RetentionMonitor {

	private final PatientAdministration patientAdministration;

	public RetentionMonitor(PatientAdministration patientAdministration) {
		this.patientAdministration = patientAdministration;
	}

	public void run() {
		// TODO: no issue yet
		throw new UnsupportedOperationException("Not implemented");
	}

	public void dataRetentionPeriodEnded(Patient patient) {
		// TODO: no issue yet
		throw new UnsupportedOperationException("Not implemented");
	}

	public void pendingConsentExpired(Patient patient) {
		// TODO: no issue yet
		throw new UnsupportedOperationException("Not implemented");
	}
}
