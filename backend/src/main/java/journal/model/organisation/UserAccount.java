package journal.model.organisation;

import java.time.Duration;
import journal.model.Language;
import org.mindrot.jbcrypt.BCrypt;

public class UserAccount {

	public enum Role {
		FCP,
		CLINIC_ADMIN,
		SYSTEM_ADMIN
	}

	public enum State {
		INVITED,
		ACTIVE,
		DEACTIVATED
	}

	public enum TextSize {
		NORMAL,
		LARGE,
		EXTRA_LARGE
	}

	private String email;
	private String storedHash;
	private Role role;
	private State state;
	private Language language;
	private TextSize textSize;
	private Duration lockAfter;

	public UserAccount(String email) {
		//validate input
		if (validateUserInput(email)){
			// db search user with email
			String dbResult = "...";
			// set all user variables like shown for email
			this.email = email;
		}
	}

	public static Boolean validateUserInput(String email) {
		if (email == null || !email.matches(
				"^(?!.*\\.\\.)(?!\\.)([A-Za-z0-9_+%-]+(?:\\.[A-Za-z0-9_+%-]+)*)@[A-Za-z0-9-]+(?:\\.[A-Za-z0-9-]+)+$"))
			throw new UnsupportedOperationException("Email doesn't match specifications");
		return true;
	}

	public static String hashPassword(String password) {
		// Define a cost factor (work factor). Default is 10.
		int logRounds = 14; // Increasing this value makes it more secure, but slower

		// Generate the salt
		String salt = BCrypt.gensalt(logRounds);

		// Hash the password with the salt
		return BCrypt.hashpw(password, salt);
	}

	public boolean verifyPassword(String password) {
		if (BCrypt.checkpw(password, storedHash))
			return true;
		throw new UnsupportedOperationException("Password is incorrect");
	}

	public void activate(String password) {
		throw new UnsupportedOperationException("Not implemented");
	}

	public void changePassword(String oldPassword, String newPassword) {
		throw new UnsupportedOperationException("Not implemented");
	}

	public void setRole(Role role) {
		throw new UnsupportedOperationException("Not implemented");
	}

	public void setPreferences(Preferences preferences) {
		throw new UnsupportedOperationException("Not implemented");
	}

	public void deactivate() {
		throw new UnsupportedOperationException("Not implemented");
	}
}
