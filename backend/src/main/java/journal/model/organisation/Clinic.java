package journal.model.organisation;

import jakarta.persistence.AttributeOverride;
import jakarta.persistence.Column;
import jakarta.persistence.Embedded;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Transient;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import journal.model.FileReference;
import util.Sanitize;

/**
 * A clinic, which owns its patients and employs its practitioners. Users only see their own clinic's data.
 *
 * <p>The clinic decides how long journals are kept after a patient's last activity. The methods that throw
 * {@code UnsupportedOperationException} belong to the planned design and are not in use.
 */
@Entity
public class Clinic {

	public enum State {
		SETUP,
		ACTIVE,
		DEACTIVATED
	}

	/** The retention periods a clinic can choose between. */
	public static final Set<Integer> RETENTION_YEARS = Set.of(5, 7, 10);

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Column(nullable = false)
	private String name;

	private String address;
	private String phone;

	@Embedded
	@AttributeOverride(name = "path", column = @Column(name = "logo_path"))
	private FileReference logo;

	private int retentionYears;

	@Enumerated(EnumType.STRING)
	@Column(nullable = false)
	private State state;

	@Transient
	private List<Patient> patients = new ArrayList<>();

	@Transient
	private List<FootCarePractitioner> employees = new ArrayList<>();

	protected Clinic() {
	}

	public Clinic(String name, String address, String phone, int retentionYears) {
		if (!RETENTION_YEARS.contains(retentionYears)) {
			throw new IllegalArgumentException("Retention must be one of " + RETENTION_YEARS + " years");
		}
		this.name = name;
		this.address = address;
		this.phone = phone;
		this.retentionYears = retentionYears;
		this.state = State.SETUP;
	}

	public Long getId() {
		return id;
	}

	public String getName() {
		return name;
	}

	public String getAddress() {
		return address;
	}

	public String getPhone() {
		return phone;
	}

	public FileReference getLogo() {
		return logo;
	}

	public int getRetentionYears() {
		return retentionYears;
	}

	public ClinicOverview getClinicOverview() {
		return new ClinicOverview(name, address, phone, retentionYears);
	}

	/** The date a patient's data should be deleted: the retention period after their last activity. */
	public LocalDate deletionDate(LocalDate lastActivity) {
		return lastActivity.plusYears(retentionYears);
	}

	/** Whether the retention period has ended. True from the deletion date itself. */
	public boolean isExpired(LocalDate lastActivity, LocalDate today) {
		return !today.isBefore(deletionDate(lastActivity));
	}

	public State getState() {
		return state;
	}

	public Patient addPatient(String name, String phone, String description) {
		throw new UnsupportedOperationException("Not implemented");
	}

	public void removePatient(Patient patient) {
		throw new UnsupportedOperationException("Not implemented");
	}

	public List<Patient> searchPatients(String query, PatientFilter filter) {
		throw new UnsupportedOperationException("Not implemented");
	}

	public FootCarePractitioner addEmployee(PersonData data, UserAccount.Role role) {
		throw new UnsupportedOperationException("Not implemented");
	}

	public List<FootCarePractitioner> getEmployees() {
		throw new UnsupportedOperationException("Not implemented");
	}

	public List<FootCarePractitioner> searchEmployees(String query) {
		throw new UnsupportedOperationException("Not implemented");
	}

	/**
	 * Changes the retention period.
	 *
	 * @throws IllegalArgumentException if it is not one of {@link #RETENTION_YEARS}
	 */
	public void setRetentionYears(int years) {
		if (!RETENTION_YEARS.contains(years)) {
			throw new IllegalArgumentException("Retention must be one of " + RETENTION_YEARS + " years");
		}
		this.retentionYears = years;
	}

	/** Validates a clinic's name, address, and phone number. */
	public static void validateDetails(String name, String address, String phone) {
		if (name == null || name.isBlank()) {
			throw new IllegalArgumentException("Clinic name is required");
		}
		if (!Sanitize.sanitizeAddress(name)) {
			throw new IllegalArgumentException("Clinic name contains invalid characters");
		}
		if (address == null || address.isBlank() || !Sanitize.sanitizeAddress(address)) {
			throw new IllegalArgumentException("Clinic address is required");
		}
		if (!Sanitize.sanitizePhone(phone)) {
			throw new IllegalArgumentException("Invalid phone number");
		}
	}

	/** Validates and updates a clinic's details and retention period. */
	public void update(String name, String address, String phone, int retentionYears) {
		name = Sanitize.trim(name);
		address = Sanitize.trim(address);
		phone = Sanitize.trim(phone);
		validateDetails(name, address, phone);
		setRetentionYears(retentionYears);
		this.name = name;
		this.address = address;
		this.phone = phone;
	}

	public List<Patient> getUpcomingDeletions() {
		throw new UnsupportedOperationException("Not implemented");
	}

	/**
	 * Closes the clinic but keeps its data.
	 *
	 * @throws IllegalStateException if it is already deactivated
	 */
	public void deactivate() {
		if (state == State.DEACTIVATED) {
			throw new IllegalStateException("Clinic is already deactivated");
		}
		this.state = State.DEACTIVATED;
	}
}
