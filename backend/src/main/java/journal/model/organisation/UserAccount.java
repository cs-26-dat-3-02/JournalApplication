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
		ACTIVE,
		INACTIVE
	}

	public enum TextSize {
		NORMAL,
		LARGE,
		EXTRA_LARGE
	}

	public class UserData {
		String email;
		Role role;
		String orgAddress;

		private UserData(String email, Role role) {
			this.email = email;
			this.role = role;
			this.orgAddress = OrgAddress.fromEmail(email);
		}

		public String getEmail() { return this.email; }
		public Role getRole() { return this.role; }
		public String getAddress() { return this.orgAddress; }
	}

	private String email;
	private String passwordHash;
	private Role role;
	private State state;
	private Language language;
	private TextSize textSize;
	private Duration lockAfter;

	public String getEmail() { return this.email; }
	public Role getRole() { return this.role; }
	public State getState() { return this.state; }
	public UserData getUserData() { return new UserData(this.email, this.role); }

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
