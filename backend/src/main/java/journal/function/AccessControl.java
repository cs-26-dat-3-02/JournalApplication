package journal.function;

import journal.model.organisation.UserAccount;
import journal.repository.UserRepository;

import org.springframework.stereotype.Service;
import org.springframework.web.bind.annotation.PostMapping;

@Service
public class AccessControl {

	private final UserRepository userRepository;

	public AccessControl(UserRepository userRepository) {
		this.userRepository = userRepository;
	}

	public UserAccount logIn(String email, String password) {
		UserAccount.validateUserInput(email);
		UserAccount user = userRepository.findByEmail(email)
				.orElseThrow(() -> new UnsupportedOperationException("Forkert email"));

		if (user.verifyPassword(password))
			return user;

		throw new UnsupportedOperationException("Login fejlede");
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
