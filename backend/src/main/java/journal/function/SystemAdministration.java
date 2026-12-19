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
import util.Sanitize;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/** Use cases for the system administrator, who creates and manages clinics but has no access to patients. */
@Service
public class SystemAdministration {

	private final ClinicRepository clinicRepository;
	private final UserRepository userRepository;

	public SystemAdministration(ClinicRepository clinicRepository, UserRepository userRepository) {
		this.clinicRepository = clinicRepository;
		this.userRepository = userRepository;
	}

	/**
	 * The clinics for the system administrator's list, filtered by name when search
	 * is given.
	 */
	@Transactional(readOnly = true)
	public List<ClinicListItem> getClinics(String search) {
		List<Clinic> found = search == null || search.isBlank()
				? clinicRepository.findAll()
				: clinicRepository.findByNameContainingIgnoreCase(search);
		return found.stream().map(this::toListItem).toList();
	}

	/** Builds one row of the list: the clinic with its administrator's name and active user count. */
	private ClinicListItem toListItem(Clinic clinic) {
		Optional<UserAccount> admin =
				userRepository.findFirstByClinicIdAndRoleOrderByIdAsc(clinic.getId(), UserAccount.Role.CLINIC_ADMIN);
		String adminName =
				admin.map(a -> a.getFirstName() + " " + a.getLastName()).orElse(null);
		long userCount = userRepository.countByClinicIdAndState(clinic.getId(), UserAccount.State.ACTIVE);

		return new ClinicListItem(
				clinic.getId(),
				clinic.getName(),
				clinic.getAddress(),
				clinic.getPhone(),
				adminName,
				userCount,
				clinic.getRetentionYears(),
				clinic.getState());
	}

	/**
	 * Creates a clinic together with its first clinic administrator.
	 *
	 * <p>Both are saved in one transaction, so there is never a clinic that nobody can log in to.
	 *
	 * @throws IllegalArgumentException if the clinic's or administrator's details are not valid
	 * @throws IllegalStateException if the email is already in use; the API answers 409
	 */
	@Transactional
	public Clinic createClinic(
			ClinicData data,
			int retentionYears,
			String adminFirstName,
			String adminLastName,
			String adminEmail,
			String adminPassword) {
		Clinic.validateDetails(data.name(), data.address(), data.phone());
		if (adminFirstName == null
				|| adminLastName == null
				|| adminEmail == null
				|| adminEmail.isBlank()
				|| adminPassword == null
				|| adminPassword.isEmpty()
				|| !Sanitize.sanitizeName(adminFirstName)
				|| !Sanitize.sanitizeName(adminLastName)
				|| !Sanitize.sanitizeEmail(adminEmail)
				|| !Sanitize.sanitizePassword(adminPassword)) {
			throw new IllegalArgumentException("Invalid admin data");
		}
		if (userRepository.existsByEmailIgnoreCase(adminEmail)) {
			throw new IllegalStateException("Email address already in use");
		}

		Clinic clinic = clinicRepository.save(new Clinic(data.name(), data.address(), data.phone(), retentionYears));

		userRepository.save(new UserAccount(
				clinic.getId(),
				UserAccount.Role.CLINIC_ADMIN,
				UserAccount.State.ACTIVE,
				adminEmail,
				UserAccount.hashPassword(adminPassword),
				adminFirstName,
				adminLastName,
				null,
				null,
				null,
				15,
				UserAccount.EmploymentState.EMPLOYED));

		return clinic;
	}

	/** Updates a clinic's details and retention period. */
	@Transactional
	public void editClinic(Clinic clinic, ClinicData data, int retentionYears) {
		clinic.update(data.name(), data.address(), data.phone(), retentionYears);
		clinicRepository.save(clinic);
	}

	/** Deactivates a clinic while keeping its stored data. */
	@Transactional
	public void deactivateClinic(Clinic clinic) {
		clinic.deactivate();
		clinicRepository.save(clinic);
	}

	/** System administrator management is currently out of scope. */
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
