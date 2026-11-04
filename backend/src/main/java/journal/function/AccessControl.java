package journal.function;

import java.util.List;
import journal.model.organisation.UserAccount;
import org.springframework.stereotype.Service;

@Service
public class AccessControl {

	private List<UserAccount> accounts;

	public static UserAccount logIn(String email, String password) {
		throw new UnsupportedOperationException("Not implemented");
	}

	public static UserAccount register(String email, String password) {
		throw new UnsupportedOperationException("Not implemented");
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
