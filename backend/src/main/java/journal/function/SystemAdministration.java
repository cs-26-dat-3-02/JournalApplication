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

	public Clinic createClinic(ClinicData data, int retentionYears, String adminName, String adminEmail) {
		// TODO: #31 (systemadministratorindstillinger)
		throw new UnsupportedOperationException("Not implemented");
	}

	public void editClinic(Clinic clinic, ClinicData data) {
		// TODO: #31 (systemadministratorindstillinger)
		throw new UnsupportedOperationException("Not implemented");
	}

	public void deactivateClinic(Clinic clinic) {
		// TODO: #31 (systemadministratorindstillinger)
		throw new UnsupportedOperationException("Not implemented");
	}

	public SystemAdministrator createSystemAdministrator(PersonData data) {
		// TODO: #31 (systemadministratorindstillinger)
		throw new UnsupportedOperationException("Not implemented");
	}

	public void editSystemAdministrator(SystemAdministrator admin, PersonData data) {
		// TODO: #31 (systemadministratorindstillinger)
		throw new UnsupportedOperationException("Not implemented");
	}

	public void deactivateSystemAdministrator(SystemAdministrator admin) {
		// TODO: #31 (systemadministratorindstillinger)
		throw new UnsupportedOperationException("Not implemented");
	}
}
