package journal.model.organisation;

import jakarta.persistence.*;
import java.time.LocalDate;
import journal.model.Language;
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

	public class UserData {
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

	// Tom konstruktør påkrævet af Hibernate/JPA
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
			int lockAfterMinutes,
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

	public static void validateEmail(String email) {
		if (email == null
				|| !email.matches(
						"^(?!.*\\.\\.)(?!\\.)([A-Za-z0-9_+%-]+(?:\\.[A-Za-z0-9_+%-]+)*)@[A-Za-z0-9-]+(?:\\.[A-Za-z0-9-]+)+$"))
			throw new IllegalArgumentException("Email doesn't match specifications");
	}

	public static void validatePassword(String password) {
		if (password == null || !password.matches("^(?=.*[0-9])(?=.*[A-ZÆØÅ])(?=.*[^a-zA-Z0-9æøåÆØÅ]).{8,}$")) {
			throw new IllegalArgumentException(
					"Password must be at least 8 characters long and contain at least 1 uppercase letter, 1 number, and 1 special character");
		}
	}

	public static void validateName(String name, String fieldName) {
		if (name == null || name.trim().isEmpty() || !name.matches("^[A-Za-zÆØÅæøåÀ-ÿ\\s'-]+$")) {
			throw new IllegalArgumentException(fieldName + " contains invalid characters or is empty");
		}
	}

	public static void validateAddress(String address) {
		if (address != null && address.isBlank()) {
			throw new IllegalArgumentException("Address cannot be empty if provided");
		}
	}

	public static void validatePhone(String phone) {
		if (phone != null && !phone.isBlank()) {
			if (!phone.matches("^\\+?[0-9\\s-]{8,15}$")) {
				throw new IllegalArgumentException("Phone number doesn't match specifications");
			}
		}
	}

	public static void validateDateOfBirth(LocalDate dateOfBirth) {
		if (dateOfBirth != null) {
			LocalDate eighteenYearsAgo = LocalDate.now().minusYears(18);
			if (dateOfBirth.isAfter(eighteenYearsAgo)) {
				throw new IllegalArgumentException("Person must be at least 18 years old");
			}
		}
	}

	public static void validateLockAfterMinutes(int lockAfterMinutes) {
		if (!(lockAfterMinutes > 0)) {
			throw new IllegalArgumentException("lockAfterMinutes must be greater than 0");
		}
	}

	public static void validateRegistration(
			String email,
			String password,
			String firstName,
			String lastName,
			String address,
			String phone,
			LocalDate dateOfBirth,
			int lockAfterMinutes) {
		validateEmail(email);
		validatePassword(password);
		validateName(firstName, "First name");
		validateName(lastName, "Last name");
		validateAddress(address);
		validatePhone(phone);
		validateDateOfBirth(dateOfBirth);
		validateLockAfterMinutes(lockAfterMinutes);
	}

	public static String hashPassword(String password) {
		// Define a cost factor (work factor). Default is 10.
		int logRounds = 14; // Increasing this value makes it more secure, but slower
		String salt = BCrypt.gensalt(logRounds);
		return BCrypt.hashpw(password, salt);
	}

	public boolean verifyPassword(String password) {
		return BCrypt.checkpw(password, this.passwordHash);
	}

	public void setPassword(String newPassword) {
		this.passwordHash = hashPassword(newPassword);
	}

	public void setRole(Role role) {
		this.role = role;
	}

	public void setPreferences(Preferences preferences) {
		this.language = preferences.language();
		this.textSize = preferences.textSize();
		this.lockAfterMinutes = (int) preferences.lockAfter().toMinutes();
	}

	public void activate(String password) {
		this.state = State.ACTIVE;
	}

	public void deactivate() {
		this.state = State.INACTIVE;
	}
}
