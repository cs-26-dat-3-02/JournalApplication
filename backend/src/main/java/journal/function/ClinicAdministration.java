package journal.function;

import java.util.List;
import journal.model.organisation.Clinic;
import journal.model.organisation.ClinicData;
import journal.model.organisation.ClinicOverview;
import journal.model.organisation.FootCarePractitioner;
import journal.model.organisation.Patient;
import journal.model.organisation.PersonData;
import journal.model.organisation.UserAccount;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Use cases for a clinic's own administration.
 *
 * <p>Only {@link #getClinicOverview} is implemented. The other methods show the planned design for the
 * clinic administrator (#29) and throw {@code UnsupportedOperationException}.
 */
@Service
public class ClinicAdministration {

	private final AccessControl accessControl;

	public ClinicAdministration(AccessControl accessControl) {
		this.accessControl = accessControl;
	}

	/** The clinic's name, contact details and retention period. */
	@Transactional(readOnly = true)
	public ClinicOverview getClinicOverview(Clinic clinic) {
		return clinic.getClinicOverview();
	}

	public void editClinicInfo(Clinic clinic, ClinicData data) {
		// TODO: #29 (klinikadministrator)
		throw new UnsupportedOperationException("Not implemented");
	}

	public void setRetentionYears(Clinic clinic, int years) {
		// TODO: #29 (klinikadministrator)
		throw new UnsupportedOperationException("Not implemented");
	}

	public FootCarePractitioner createEmployee(Clinic clinic, PersonData data, UserAccount.Role role) {
		// TODO: #29 (klinikadministrator)
		throw new UnsupportedOperationException("Not implemented");
	}

	public List<FootCarePractitioner> getEmployees(Clinic clinic) {
		// TODO: #29 (klinikadministrator)
		throw new UnsupportedOperationException("Not implemented");
	}

	public List<FootCarePractitioner> searchEmployee(Clinic clinic, String query) {
		// TODO: #29 (klinikadministrator)
		throw new UnsupportedOperationException("Not implemented");
	}

	public void editEmployeeRole(FootCarePractitioner employee, UserAccount.Role role) {
		// TODO: #29 (klinikadministrator)
		throw new UnsupportedOperationException("Not implemented");
	}

	public void deactivateEmployee(FootCarePractitioner employee) {
		// TODO: #29 (klinikadministrator)
		throw new UnsupportedOperationException("Not implemented");
	}

	public List<Patient> getUpcomingDeletions(Clinic clinic) {
		// TODO: #29 (klinikadministrator)
		throw new UnsupportedOperationException("Not implemented");
	}
}
