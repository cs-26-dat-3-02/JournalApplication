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

	// Purpose: copy
	public Person(Person person) {
		this.id = person.id;
		this.firstName = person.firstName;
		this.lastName = person.lastName;

		this.phone = person.phone;
		this.email = person.email;
		this.address = person.address;
		this.dateOfBirth = person.dateOfBirth;
	}

	public Person(String firstName, String lastName, String phone) {
		this.firstName = firstName;
		this.lastName = lastName;
		this.phone = phone;
	}

	protected Person() {
	}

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

	public void updatePersonData(PersonData data) {
		this.firstName = data.firstName() != null ? data.firstName() : firstName;
		this.lastName = data.lastName() != null ? data.lastName() : lastName;
		this.phone = data.phone() != null ? data.phone() : phone;
		this.email = data.email() != null ? data.email() : email;
		this.address = data.address() != null ? data.address() : address;
		this.dateOfBirth = data.dateOfBirth() != null ? data.dateOfBirth() : dateOfBirth;
	}
}
