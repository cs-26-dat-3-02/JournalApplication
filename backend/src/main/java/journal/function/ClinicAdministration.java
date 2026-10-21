package journal.function;

import java.util.List;
import journal.model.organisation.Clinic;
import journal.model.organisation.ClinicData;
import journal.model.organisation.FootCarePractitioner;
import journal.model.organisation.Patient;
import journal.model.organisation.PersonData;
import journal.model.organisation.UserAccount;
import org.springframework.stereotype.Service;

@Service
public class ClinicAdministration {

	private final AccessControl accessControl;

	public ClinicAdministration(AccessControl accessControl) {
		this.accessControl = accessControl;
	}

	public void editClinicInfo(Clinic clinic, ClinicData data) {
		throw new UnsupportedOperationException("Not implemented");
	}

	public void setRetentionPeriod(Clinic clinic, Clinic.RetentionPeriod period) {
		throw new UnsupportedOperationException("Not implemented");
	}

	public FootCarePractitioner createEmployee(Clinic clinic, PersonData data, UserAccount.Role role) {
		throw new UnsupportedOperationException("Not implemented");
	}

	public List<FootCarePractitioner> getEmployees(Clinic clinic) {
		throw new UnsupportedOperationException("Not implemented");
	}

	public List<FootCarePractitioner> searchEmployee(Clinic clinic, String query) {
		throw new UnsupportedOperationException("Not implemented");
	}

	public void editEmployeeRole(FootCarePractitioner employee, UserAccount.Role role) {
		throw new UnsupportedOperationException("Not implemented");
	}

	public void deactivateEmployee(FootCarePractitioner employee) {
		throw new UnsupportedOperationException("Not implemented");
	}

	public List<Patient> getUpcomingDeletions(Clinic clinic) {
		throw new UnsupportedOperationException("Not implemented");
	}
}
