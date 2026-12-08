package journal.function;

import java.util.List;
import java.util.Optional;
import journal.model.organisation.Clinic;
import journal.model.organisation.ClinicData;
import journal.model.organisation.ClinicListItem;
import journal.model.organisation.PersonData;
import journal.model.organisation.SystemAdministrator;
import journal.model.organisation.UserAccount;
import journal.repository.ClinicRepository;
import journal.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class SystemAdministration {

	private final AccessControl accessControl;
	private final ClinicRepository clinicRepository;
	private final UserRepository userRepository;

	public SystemAdministration(
			AccessControl accessControl, ClinicRepository clinicRepository, UserRepository userRepository) {
		this.accessControl = accessControl;
		this.clinicRepository = clinicRepository;
		this.userRepository = userRepository;
	}

	/** The clinics for the system administrator's list, filtered by name when search is given. */
	@Transactional(readOnly = true)
	public List<ClinicListItem> getClinics(String search) {
		List<Clinic> found = search == null || search.isBlank()
				? clinicRepository.findAll()
				: clinicRepository.findByNameContainingIgnoreCase(search);
		return found.stream().map(this::toListItem).toList();
	}

	/** Builds one row of the list: the clinic with its administrator's name and number of users. */
	private ClinicListItem toListItem(Clinic clinic) {
		// Finds the clinic admin
		Optional<UserAccount> admin =
				userRepository.findFirstByClinicIdAndRoleOrderByIdAsc(clinic.getId(), UserAccount.Role.CLINIC_ADMIN);
		// Gets the full name of the admin or NULL if none exists
		String adminName =
				admin.map(a -> a.getFirstName() + " " + a.getLastName()).orElse(null);

		// Counts the acrive users of the clinc.
		long userCount = userRepository.countByClinicIdAndState(clinic.getId(), UserAccount.State.ACTIVE);

		return new ClinicListItem(
				clinic.getId(),
				clinic.getName(),
				clinic.getAddress(),
				adminName,
				userCount,
				clinic.getRetentionYears(),
				clinic.getState());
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
