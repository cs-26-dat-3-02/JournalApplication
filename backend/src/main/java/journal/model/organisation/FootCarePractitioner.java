package journal.model.organisation;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Table;
import jakarta.persistence.Transient;
import java.time.LocalDate;
import org.hibernate.annotations.SQLRestriction;

/**
 * A practitioner employed at a clinic; clinic administrators are practitioners too. Maps only the
 * rows of {@code users} with those roles.
 */
@Entity
@Table(name = "users")
@SQLRestriction("role IN ('FCP', 'CLINIC_ADMIN')")
public class FootCarePractitioner extends Person {

	public enum EmploymentState {
		EMPLOYED,
		FORMER
	}

	@Enumerated(EnumType.STRING)
	@Column(name = "employment_state")
	private EmploymentState employmentState;

	@Column(name = "employment_start")
	private LocalDate employmentStart;

	@Column(name = "employment_end")
	private LocalDate employmentEnd;

	// TODO: map the account columns of users as an @Embedded UserAccount when login is built
	@Transient
	private UserAccount account;

	protected FootCarePractitioner() {}

	public EmploymentState getEmploymentState() {
		return employmentState;
	}

	public LocalDate getEmploymentStart() {
		return employmentStart;
	}

	public LocalDate getEmploymentEnd() {
		return employmentEnd;
	}

	public void terminateEmployment(LocalDate date) {
		// TODO: #29 (klinikadministrator)
		throw new UnsupportedOperationException("Not implemented");
	}

	public Activity getActivity() {
		// TODO: #30 (profilindstillinger)
		throw new UnsupportedOperationException("Not implemented");
	}
}
