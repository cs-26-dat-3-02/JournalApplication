package journal.function;

import journal.model.organisation.Activity;
import journal.model.organisation.PersonData;
import journal.model.organisation.Preferences;
import journal.model.organisation.UserAccount;
import org.springframework.stereotype.Service;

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

	public void changePassword(UserAccount user, String oldPassword, String newPassword) {
		// TODO: #30 (profilindstillinger)
		throw new UnsupportedOperationException("Not implemented");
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
