package journal.function;

import journal.model.organisation.FootCarePractitioner;
import journal.model.organisation.LoginRequest;
import journal.model.organisation.RegisterRequest;
import journal.model.organisation.UserAccount;
import journal.repository.FootCarePractitionerRepository;
import journal.repository.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AccessControl {

	private final UserRepository userRepository;
	private final FootCarePractitionerRepository practitioners;
	// TODO: must be deleted when login is implemented.
	private final Long devUserId;

	public AccessControl(
			UserRepository userRepository,
			FootCarePractitionerRepository practitioners,
			@Value("${journal.dev.user-id:#{null}}") Long devUserId) {
		this.userRepository = userRepository;
		this.practitioners = practitioners;
		this.devUserId = devUserId;
	}

	@Transactional(readOnly = true)
	public UserAccount logIn(LoginRequest loginRequest) {
		UserAccount.validateEmail(loginRequest.email());
		if (loginRequest.password() == null) throw new IllegalArgumentException("Login failed");
		UserAccount user = userRepository
				.findByEmail(loginRequest.email())
				.orElseThrow(() -> new IllegalArgumentException("Login failed"));
		if (user.verifyPassword(loginRequest.password())) return user;
		throw new IllegalArgumentException("Login failed");
	}

	@Transactional
	public UserAccount register(RegisterRequest registerRequest, UserAccount.UserData userData) {
		UserAccount.validateRegistration(
				registerRequest.email(),
				registerRequest.password(),
				registerRequest.firstName(),
				registerRequest.lastName(),
				registerRequest.address(),
				registerRequest.phone(),
				registerRequest.dateOfBirth());
		if (registerRequest.role() == null || registerRequest.role() == UserAccount.Role.SYSTEM_ADMIN)
			throw new IllegalArgumentException("Role not allowed");

		UserAccount fetchedUser = userRepository
				.findByEmail(userData.getEmail())
				.orElseThrow(() -> new IllegalArgumentException("User credentials are incorrect"));
		UserAccount newUser = new UserAccount(
				fetchedUser.getClinicId(),
				registerRequest.role(),
				UserAccount.State.ACTIVE,
				registerRequest.email(),
				UserAccount.hashPassword(registerRequest.password()),
				registerRequest.firstName(),
				registerRequest.lastName(),
				registerRequest.address(),
				registerRequest.phone(),
				registerRequest.dateOfBirth(),
				registerRequest.lockAfterMinutes(),
				UserAccount.EmploymentState.EMPLOYED);
		UserAccount savedUser = userRepository.save(newUser);
		return savedUser;
	}

	@Transactional
	public void changePassword(UserAccount.UserData userData, String oldPassword, String newPassword) {
		UserAccount user = userRepository
				.findByEmail(userData.getEmail())
				.orElseThrow(() -> new IllegalArgumentException("User not found"));
		if (oldPassword == null || !user.verifyPassword(oldPassword))
			throw new IllegalArgumentException("Current password is incorrect");
		UserAccount.validatePassword(newPassword);
		user.setPassword(newPassword);
	}

	public void logOut() {
		// TODO: #21 (accesscontrol)
		throw new UnsupportedOperationException("Not implemented");
	}

	public boolean checkAccess(UserAccount user, String function) {
		// TODO: #21 (accesscontrol) also check that the patient belongs to the user's clinic, and call it
		// from every function in journal.function, so no endpoint can return another clinic's data. Throw
		// Spring Security's AccessDeniedException, which it answers with 403.
		throw new UnsupportedOperationException("Not implemented");
	}

	public void lockScreen() {
		// TODO: #21 (accesscontrol)
		throw new UnsupportedOperationException("Not implemented");
	}

	public boolean unlock(UserAccount user, String password) {
		// TODO: #21 (accesscontrol)
		throw new UnsupportedOperationException("Not implemented");
	}

	public UserAccount acceptInvitation(String token, String password) {
		// TODO: #21 (accesscontrol)
		throw new UnsupportedOperationException("Not implemented");
	}

	/**
	 * The practitioner using the system. Until login is built this is the user set in
	 * {@code journal.dev.user-id}, which only the dev profile sets.
	 */
	public FootCarePractitioner currentPractitioner() {
		// TODO: #21 (accesscontrol) return the logged-in user and remove journal.dev.user-id
		if (devUserId == null) {
			throw new NotLoggedInException();
		}
		return practitioners.findById(devUserId).orElseThrow(NotLoggedInException::new);
	}
}
