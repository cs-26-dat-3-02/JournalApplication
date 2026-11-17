package journal.model.organisation;

<<<<<<< HEAD
=======
import jakarta.persistence.Column;
>>>>>>> d440ce677a2b6af34c72b1c0b446d452d33766cd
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

<<<<<<< HEAD
=======
	@Column(name = "first_name")
>>>>>>> d440ce677a2b6af34c72b1c0b446d452d33766cd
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
}
