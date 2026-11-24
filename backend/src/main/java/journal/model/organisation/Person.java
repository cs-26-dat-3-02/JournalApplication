package journal.model.organisation;

import jakarta.persistence.Column;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.MappedSuperclass;
import java.time.LocalDate;

/** The name and contact details shared by patients and practitioners. */
@MappedSuperclass
public abstract class Person {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Column(name = "first_name")
	private String firstName;

	@Column(name = "last_name")
	private String lastName;

	private String phone;
	private String email;
	private String address;

	@Column(name = "date_of_birth")
	private LocalDate dateOfBirth;

	public Long getId() {
		return id;
	}

	public String getFirstName() {
		return firstName;
	}

	public String getLastName() {
		return lastName;
	}

	public String getPhone() {
		return phone;
	}

	public String getEmail() {
		return email;
	}

	public String getAddress() {
		return address;
	}

	public LocalDate getDateOfBirth() {
		return dateOfBirth;
	}

	protected void updateDetails(PersonData data) {
		if (data == null) {
			return;
		}
		if (data.firstName() != null && !data.firstName().isBlank()) {
			this.firstName = data.firstName();
		}
		this.lastName = data.lastName();
		this.phone = data.phone();
		this.email = data.email();
		this.address = data.address();
		this.dateOfBirth = data.dateOfBirth();
	}
}
