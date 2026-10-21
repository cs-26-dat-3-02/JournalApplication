package journal.model.organisation;

import java.util.List;
import journal.model.FileReference;

public class Clinic {

	public enum State {
		SETUP,
		ACTIVE,
		DEACTIVATED
	}

	public enum RetentionPeriod {
		FIVE_YEARS,
		SEVEN_YEARS,
		TEN_YEARS
	}

	private String name;
	private String address;
	private String phone;
	private FileReference logo;
	private RetentionPeriod retentionPeriod;
	private State state;
	private List<Patient> patients;
	private List<FootCarePractitioner> employees;

	public Patient addPatient(String name, String phone, String description) {
		throw new UnsupportedOperationException("Not implemented");
	}

	public void removePatient(Patient patient) {
		throw new UnsupportedOperationException("Not implemented");
	}

	public List<Patient> searchPatients(String query, PatientFilter filter) {
		throw new UnsupportedOperationException("Not implemented");
	}

	public FootCarePractitioner addEmployee(PersonData data, UserAccount.Role role) {
		throw new UnsupportedOperationException("Not implemented");
	}

	public List<FootCarePractitioner> getEmployees() {
		throw new UnsupportedOperationException("Not implemented");
	}

	public List<FootCarePractitioner> searchEmployees(String query) {
		throw new UnsupportedOperationException("Not implemented");
	}

	public void setRetentionPeriod(RetentionPeriod period) {
		throw new UnsupportedOperationException("Not implemented");
	}

	public List<Patient> getUpcomingDeletions() {
		throw new UnsupportedOperationException("Not implemented");
	}

	public void deactivate() {
		throw new UnsupportedOperationException("Not implemented");
	}
}
