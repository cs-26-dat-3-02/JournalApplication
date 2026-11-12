package journal.model.organisation;

import journal.model.Language;
import jakarta.persistence.*;
import java.time.LocalDate;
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

		private UserData(String email, Role role) {
			this.email = email;
			this.role = role;
			this.orgAddress = OrgAddress.fromEmail(email);
		}

		public String getEmail() { return this.email; }
		public Role getRole() { return this.role; }
		public String getAddress() { return this.orgAddress; }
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
	protected UserAccount() {
	}

	public UserAccount(Long clinicId, Role role, State state, String email, String passwordHash, String firstName,
			String lastName, String address, String phone, LocalDate dateOfBirth, int lockAfterMinutes, EmploymentState employmentState) {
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

	public Long getId() { return id; }
	public long getClinicId() { return clinicId; }
    public Role getRole() { return role; }
	public State getState() { return state; }
    public String getEmail() { return email; }
    public String getFirstName() { return firstName; }
	public String getLastName() { return lastName; }
	public String getAddress() { return address; }
	public String getPhone() { return phone; }
	public LocalDate getDateOfBirth() { return dateOfBirth; }
	public EmploymentState getEmploymentState() { return employmentState; }

	public static Boolean validateUserInput(String email) {
		//Regex made by AI
		if (email == null || !email.matches(
				"^(?!.*\\.\\.)(?!\\.)([A-Za-z0-9_+%-]+(?:\\.[A-Za-z0-9_+%-]+)*)@[A-Za-z0-9-]+(?:\\.[A-Za-z0-9-]+)+$"))
			throw new UnsupportedOperationException("Email doesn't match specifications");
		return true;
	}

	public static void validatePassword(String password) {
		if (password == null || password.length() < 8) {
			throw new IllegalArgumentException("Password must be at least 8 characters long");
		}
	}

	public static void validateName(String name, String fieldName) {
		if (name == null || name.trim().isEmpty() || !name.matches("^[A-Za-zÆØÅæøåÀ-ÿ\\s'-]+$")) {
			throw new IllegalArgumentException(fieldName + " contains invalid characters or is empty");
		}
	}

	public static void validatePhone(String phone) {
		// Tillader tomme/null numre hvis telefon er valgfri, ellers tjekker den formatet (f.eks. danske og internationale numre)
		if (phone != null && !phone.isBlank() && !phone.matches("^\\+?[0-9\\s-]{8,15}$")) {
			throw new IllegalArgumentException("Phone number doesn't match specifications");
		}
	}

	public static void validateDateOfBirth(LocalDate dateOfBirth) {
		if (dateOfBirth == null) {
			throw new IllegalArgumentException("Date of birth cannot be null");
		}
		if (dateOfBirth.isAfter(LocalDate.now())) {
			throw new IllegalArgumentException("Date of birth cannot be in the future");
		}
	}

	public static String hashPassword(String password) {
		// Define a cost factor (work factor). Default is 10.
		int logRounds = 14; // Increasing this value makes it more secure, but slower
		String salt = BCrypt.gensalt(logRounds);
		return BCrypt.hashpw(password, salt);
	}


	public boolean verifyPassword(String password) {
		if (BCrypt.checkpw(password, this.passwordHash))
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
