package journal.function;

import journal.model.organisation.RegisterRequest;
import journal.model.organisation.LoginRequest;
import journal.model.organisation.UserAccount;
import journal.repository.UserRepository;
import org.springframework.stereotype.Service;

@Service
public class AccessControl {

	private final UserRepository userRepository;

	public AccessControl(UserRepository userRepository) {
		this.userRepository = userRepository;
	}

	public UserAccount logIn(LoginRequest loginRequest) {
		UserAccount.validateUserInput(loginRequest.email());
		UserAccount user = userRepository.findByEmail(loginRequest.email())
				.orElseThrow(() -> new UnsupportedOperationException("Forkert email"));

		if (user.verifyPassword(loginRequest.password()))
			return user;

		throw new UnsupportedOperationException("Login fejlede");
	}

	public UserAccount register(RegisterRequest registerRequest, UserAccount.UserData userData) {
		UserAccount.validateUserInput(registerRequest.email());

		UserAccount fetchedUser = userRepository.findByEmail(userData.getEmail()).orElseThrow(() -> new UnsupportedOperationException("Ikke tilladt"));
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
