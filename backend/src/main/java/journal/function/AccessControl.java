package journal.function;

import journal.model.organisation.RegisterRequest;
import journal.model.organisation.LoginRequest;
import journal.model.organisation.UserAccount;
import journal.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AccessControl {

	private UserRepository userRepository;

	public AccessControl(UserRepository userRepository) {
		this.userRepository = userRepository;
	}

	@Transactional(readOnly = true)
	public UserAccount logIn(LoginRequest loginRequest) {
		UserAccount.validateEmail(loginRequest.email());
		UserAccount.validatePassword(loginRequest.password());
		UserAccount user = userRepository.findByEmail(loginRequest.email())
				.orElseThrow(() -> new UnsupportedOperationException("Forkert email"));
		if (user.verifyPassword(loginRequest.password()))
			return user;
		throw new IllegalArgumentException("Forkert email eller password");
	}

	@Transactional
	public UserAccount register(RegisterRequest registerRequest, UserAccount.UserData userData) {
		UserAccount.validateRegistration(registerRequest.email(), registerRequest.password(),
				registerRequest.firstName(),
				registerRequest.lastName(), registerRequest.address(), registerRequest.phone(),
				registerRequest.dateOfBirth());

		UserAccount fetchedUser = userRepository.findByEmail(userData.getEmail())
				.orElseThrow(() -> new IllegalArgumentException("Ikke tilladt"));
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
		UserAccount user = userRepository.findByEmail(userData.getEmail())
				.orElseThrow(() -> new IllegalArgumentException("Bruger ikke fundet"));
		if (oldPassword == null || user.verifyPassword(oldPassword))
			throw new IllegalArgumentException("Current password is incorrect");
		UserAccount.validatePassword(newPassword);
		user.setPassword(newPassword);
	}

	public void logOut() {
		throw new UnsupportedOperationException("Not implemented");
	}

	public boolean checkAccess(UserAccount user, String function) {
		throw new UnsupportedOperationException("Not implemented");
	}

	public void lockScreen() {
		throw new UnsupportedOperationException("Not implemented");
	}

	public boolean unlock(UserAccount user, String password) {
		throw new UnsupportedOperationException("Not implemented");
	}

	public UserAccount acceptInvitation(String token, String password) {
		throw new UnsupportedOperationException("Not implemented");
	}
}
