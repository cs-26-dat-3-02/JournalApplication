package journal.function;

import journal.model.organisation.FootCarePractitioner;
import journal.model.organisation.LoginRequest;
import journal.model.organisation.RegisterRequest;
import journal.model.organisation.UserAccount;
import journal.repository.FootCarePractitionerRepository;
import journal.repository.UserRepository;
<<<<<<< HEAD
import java.util.List;
import journal.model.organisation.FootCarePractitioner;
import journal.model.organisation.UserAccount;
import journal.repository.FootCarePractitionerRepository;
=======
>>>>>>> d440ce677a2b6af34c72b1c0b446d452d33766cd
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

@Service
public class AccessControl {

	private final UserRepository userRepository;
	private final FootCarePractitionerRepository practitioners;
	// TODO: must be deleted when login is implemented.
	private final Long devUserId;
<<<<<<< HEAD

	private List<UserAccount> accounts;
=======
>>>>>>> d440ce677a2b6af34c72b1c0b446d452d33766cd

	public AccessControl(
			UserRepository userRepository,
			FootCarePractitionerRepository practitioners,
			@Value("${journal.dev.user-id:#{null}}") Long devUserId) {
		this.userRepository = userRepository;
		this.practitioners = practitioners;
		this.devUserId = devUserId;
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
		UserAccount fetchedUser = userRepository.findByEmail(userData.getEmail())
				.orElseThrow(() -> new UnsupportedOperationException("Ikke tilladt"));
		UserAccount newUser = new UserAccount(
				registerRequest.clinicId(),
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
		// TODO: #21 (accesscontrol)
		throw new UnsupportedOperationException("Not implemented");
	}

	public boolean checkAccess(UserAccount user, String function) {
<<<<<<< HEAD
		// TODO: #21 (accesscontrol) also check that the patient belongs to the user's
		// clinic, and call it
		// from every function in journal.function, so no endpoint can return another
		// clinic's data. Throw
=======
		// TODO: #21 (accesscontrol) also check that the patient belongs to the user's clinic, and call it
		// from every function in journal.function, so no endpoint can return another clinic's data. Throw
>>>>>>> d440ce677a2b6af34c72b1c0b446d452d33766cd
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

<<<<<<< HEAD
	public AccessControl(
			FootCarePractitionerRepository practitioners, @Value("${journal.dev.user-id:#{null}}") Long devUserId) {
		this.practitioners = practitioners;
		this.devUserId = devUserId;
	}

	/**
	 * The practitioner using the system. Until login is built this is the user set
	 * in
	 * {@code journal.dev.user-id}, which only the dev profile sets.
	 */
	public FootCarePractitioner currentPractitioner() {
		// TODO: #21 (accesscontrol) return the logged-in user and remove
		// journal.dev.user-id
=======
	/**
	 * The practitioner using the system. Until login is built this is the user set in
	 * {@code journal.dev.user-id}, which only the dev profile sets.
	 */
	public FootCarePractitioner currentPractitioner() {
		// TODO: #21 (accesscontrol) return the logged-in user and remove journal.dev.user-id
>>>>>>> d440ce677a2b6af34c72b1c0b446d452d33766cd
		if (devUserId == null) {
			throw new NotLoggedInException();
		}
		return practitioners.findById(devUserId).orElseThrow(NotLoggedInException::new);
	}
}
