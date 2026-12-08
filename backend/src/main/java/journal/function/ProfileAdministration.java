package journal.function;

import journal.model.organisation.Activity;
import journal.model.organisation.PersonData;
import journal.model.organisation.Preferences;
import journal.model.organisation.UserAccount;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ProfileAdministration {

	private final AccessControl accessControl;

	public ProfileAdministration(AccessControl accessControl) {
		this.accessControl = accessControl;
	}

	public void updateProfile(UserAccount user, PersonData data) {
		// TODO: #30 (profilindstillinger)
		throw new UnsupportedOperationException("Not implemented");
	}

	@Transactional 
	public void changePassword(UserAccount.UserData userData, String currentPassword, String newPassword) {
		UserAccount user = accessControl.findUser(userData.getEmail(), "User not found");
		if (!user.verifyPassword(currentPassword)) {
			throw new IllegalArgumentException("Password is incorrect");
		}
		UserAccount.validatePassword(newPassword);
		user.setPassword(newPassword);
	}

	public void setPreferences(UserAccount user, Preferences preferences) {
		// TODO: #30 (profilindstillinger)
		throw new UnsupportedOperationException("Not implemented");
	}

	public Activity getMyActivity(UserAccount user) {
		// TODO: #30 (profilindstillinger)
		throw new UnsupportedOperationException("Not implemented");
	}
}
