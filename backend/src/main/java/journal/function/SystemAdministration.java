package journal.function;

import java.util.List;
import journal.model.organisation.Clinic;
import journal.model.organisation.ClinicData;
import journal.model.organisation.PersonData;
import journal.model.organisation.SystemAdministrator;
import org.springframework.stereotype.Service;

@Service
public class SystemAdministration {

	private final AccessControl accessControl;
	private List<Clinic> clinics;

	public SystemAdministration(AccessControl accessControl) {
		this.accessControl = accessControl;
	}

	public Clinic createClinic(ClinicData data, Clinic.RetentionPeriod period, String adminName, String adminEmail) {
		throw new UnsupportedOperationException("Not implemented");
	}

	public void editClinic(Clinic clinic, ClinicData data) {
		throw new UnsupportedOperationException("Not implemented");
	}

	public void deactivateClinic(Clinic clinic) {
		throw new UnsupportedOperationException("Not implemented");
	}

	public SystemAdministrator createSystemAdministrator(PersonData data) {
		throw new UnsupportedOperationException("Not implemented");
	}

	public void editSystemAdministrator(SystemAdministrator admin, PersonData data) {
		throw new UnsupportedOperationException("Not implemented");
	}

	public void deactivateSystemAdministrator(SystemAdministrator admin) {
		throw new UnsupportedOperationException("Not implemented");
	}
}
