package journal.model.organisation;

import jakarta.persistence.*;
import java.io.Serializable;
import java.time.LocalDate;
import journal.model.Language;
import util.Sanitize;

import org.mindrot.jbcrypt.BCrypt;

@Entity
@Table(name = "users")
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

	public enum EmploymentState {
		EMPLOYED,
		FORMER
	}

	public static class UserData implements Serializable {
		private static final long serialVersionUID = 1L;

		String email;
		Role role;
		String orgAddress;
		String firstName;
		String lastName;
		Long clinicId;

		private UserData(String email, Role role, String firstName, String lastName, Long clinicId) {
			this.email = email;
			this.role = role;
			this.orgAddress = OrgAddress.fromEmail(email);
			this.firstName = firstName;
			this.lastName = lastName;
			this.clinicId = clinicId;
		}

		public String getEmail() {
			return this.email;
		}

		public Role getRole() {
			return this.role;
		}

		public String getAddress() {
			return this.orgAddress;
		}

		public String getFirstName() {
			return this.firstName;
		}

		public String getLastName() {
			return this.lastName;
		}

		public Long getClinicId() {
			return this.clinicId;
		}
	}

	public UserData getUserData() {
		return new UserData(this.email, this.role, this.firstName, this.lastName, this.clinicId);
	}

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Column(name = "clinic_id")
	private Long clinicId;

	@Enumerated(EnumType.STRING)
	@Column(nullable = false)
	private Role role;

	@Enumerated(EnumType.STRING)
	@Column(nullable = false)
	private State state;

	@Column(nullable = false, unique = true)
	private String email;

	@Column(name = "password_hash", nullable = false)
	private String passwordHash;

	@Column(name = "first_name", nullable = false)
	private String firstName;

	@Column(name = "last_name", nullable = false)
	private String lastName;

	private String phone;
	private String address;

	@Column(name = "date_of_birth")
	private LocalDate dateOfBirth;

	@Enumerated(EnumType.STRING)
	@Column(nullable = false)
	private Language language = Language.DA;

	@Enumerated(EnumType.STRING)
	@Column(name = "text_size", nullable = false)
	private TextSize textSize = TextSize.NORMAL;

	@Column(name = "lock_after_minutes")
	private Integer lockAfterMinutes;

	@Enumerated(EnumType.STRING)
	@Column(name = "employment_state")
	private EmploymentState employmentState;

	@Column(name = "employment_start")
	private LocalDate employmentStart = LocalDate.now();

	@Column(name = "employment_end")
	private LocalDate employmentEnd;

	protected UserAccount() {}

	public UserAccount(
			Long clinicId,
			Role role,
			State state,
			String email,
			String passwordHash,
			String firstName,
			String lastName,
			String address,
			String phone,
			LocalDate dateOfBirth,
			Integer lockAfterMinutes,
			EmploymentState employmentState) {
		this.clinicId = clinicId;
		this.role = role;
		this.state = state;
		this.email = email;
		this.passwordHash = passwordHash;
		this.firstName = firstName;
		this.lastName = lastName;
		this.address = address;
		this.phone = phone;
		this.dateOfBirth = dateOfBirth;
		this.lockAfterMinutes = lockAfterMinutes;
		this.employmentState = employmentState;
	}

	//Getters for user fields
	public Long getId() {
		return id;
	}

	public Long getClinicId() {
		return clinicId;
	}

	public Role getRole() {
		return role;
	}

	public State getState() {
		return state;
	}

	public String getEmail() {
		return email;
	}

	public String getFirstName() {
		return firstName;
	}

	public String getLastName() {
		return lastName;
	}

	public String getAddress() {
		return address;
	}

	public String getPhone() {
		return phone;
	}

	public LocalDate getDateOfBirth() {
		return dateOfBirth;
	}

	public EmploymentState getEmploymentState() {
		return employmentState;
	}

	//Setters for user fields
	public void setPassword(String newPassword) {
		this.passwordHash = hashPassword(newPassword);
	}

	public void setRole(Role role) {
		this.role = role;
	}

	public void setPreferences(Preferences preferences) {
		this.language = preferences.language();
		this.textSize = preferences.textSize();
		this.lockAfterMinutes = preferences.lockAfterMinutes();
	}

	public void setFirstName(String firstName) {
		this.firstName = firstName;
	}

	public void setLastName(String lastName) {
		this.lastName = lastName;
	}

	public void setEmail(String email) {
		this.email = email;
	}

	public void setPhone(String phone) {
		this.phone = phone;
	}

	public void setAddress(String address) {
		this.address = address;
	}

	public void setDateOfBirth(LocalDate dateOfBirth) {
		this.dateOfBirth = dateOfBirth;
	}

	public void activate(String password) {
		if (!Sanitize.sanitizePassword(password)) {
			throw new IllegalArgumentException("Password does not meet the requirements");
		}
		setPassword(password);
		this.state = State.ACTIVE;
	}

	public void deactivate() {
		this.state = State.INACTIVE;
	}

	//Hashing functions for generating and verifying hash
	public static String hashPassword(String password) {
		// Define a cost factor (work factor). Default is 10.
		int logRounds = 14; // Increasing this value makes it more secure, but slower
		String salt = BCrypt.gensalt(logRounds);
		return BCrypt.hashpw(password, salt);
	}

	public boolean verifyPassword(String password) {
		return BCrypt.checkpw(password, this.passwordHash);
	}
}
