package journal.model.organisation;

import java.time.Duration;
import journal.model.Language;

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
	private String passwordHash;
	private Role role;
	private State state;
	private Language language;
	private TextSize textSize;
	private Duration lockAfter;

	public String getEmail() {return this.email;}
	public Role getRole() {return this.role;}

	public boolean verifyPassword(String password) {
		throw new UnsupportedOperationException("Not implemented");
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
