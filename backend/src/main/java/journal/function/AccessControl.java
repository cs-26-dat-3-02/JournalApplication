package journal.function;

import java.util.List;
import journal.model.organisation.FootCarePractitioner;
import journal.model.organisation.UserAccount;
import journal.repository.FootCarePractitionerRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

@Service
public class AccessControl {

	private final FootCarePractitionerRepository practitioners;
	// TODO: must be deleted when login is implemented.
	private final Long devUserId;

	private List<UserAccount> accounts;

	public static UserAccount logIn(String email, String password) {
		throw new UnsupportedOperationException("Not implemented");
	}

	public static UserAccount register(String email, String password) {
		throw new UnsupportedOperationException("Not implemented");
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

	public AccessControl(
			FootCarePractitionerRepository practitioners, @Value("${journal.dev.user-id:#{null}}") Long devUserId) {
		this.practitioners = practitioners;
		this.devUserId = devUserId;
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
