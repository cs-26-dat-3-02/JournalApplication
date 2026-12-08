package journal.function;

import static org.assertj.core.api.Assertions.assertThat;

import jakarta.persistence.EntityManager;
import java.time.LocalDate;
import java.util.List;
import journal.TestcontainersConfiguration;
import journal.model.organisation.Clinic;
import journal.model.organisation.ClinicListItem;
import journal.model.organisation.UserAccount;
import journal.repository.ClinicRepository;
import journal.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest
@Import(TestcontainersConfiguration.class)
@Transactional
class SystemAdministrationTest {

	@Autowired
	private SystemAdministration systemAdministration;

	@Autowired
	private ClinicRepository clinicRepository;

	@Autowired
	private UserRepository userRepository;

	@Autowired
	private EntityManager em;

	private Clinic aarhus;
	private Clinic odense;

	/**
	 * Two clinics. Aarhus has an administrator, an active practitioner and one who has left;
	 * Odense has no users yet.
	 */
	@BeforeEach
	void setUp() {
		aarhus = clinicRepository.save(new Clinic("Fodklinikken Aarhus", "Strøget 1, 8000 Aarhus C", "12345678", 5));
		odense = clinicRepository.save(new Clinic("Fodpleje Odense", "Vestergade 2, 5000 Odense C", "87654321", 7));

		addUser(
				aarhus,
				UserAccount.Role.CLINIC_ADMIN,
				UserAccount.State.ACTIVE,
				"admin@aarhus.dk",
				"Søren",
				"Kierkegaard");
		addUser(aarhus, UserAccount.Role.FCP, UserAccount.State.ACTIVE, "anna@aarhus.dk", "Anna", "Hansen");
		addUser(aarhus, UserAccount.Role.FCP, UserAccount.State.INACTIVE, "gammel@aarhus.dk", "Gamle", "Medarbejder");

		em.flush();
		em.clear();
	}

	/** Saves a user in `clinic`. Only the fields the tests look at vary. */
	private void addUser(
			Clinic clinic,
			UserAccount.Role role,
			UserAccount.State state,
			String email,
			String firstName,
			String lastName) {
		userRepository.save(new UserAccount(
				clinic.getId(),
				role,
				state,
				email,
				UserAccount.hashPassword("Password123!"),
				firstName,
				lastName,
				"Testvej 1",
				"12345678",
				LocalDate.of(1990, 1, 1),
				15,
				UserAccount.EmploymentState.EMPLOYED));
	}

	/** Finds a clinic's row in the list by its name. */
	private ClinicListItem rowFor(List<ClinicListItem> rows, String name) {
		return rows.stream().filter(r -> r.name().equals(name)).findFirst().orElseThrow();
	}

	// ---------------------------------------------------------------------------
	// Tests
	// ---------------------------------------------------------------------------

	/**
	 * Purpose: Without a search the list holds every clinic, with its administrator's name and the
	 * number of active users.
	 *
	 * <p>Aarhus has three users, but one has left, so the expected count is 2.
	 */
	@Test
	void listsAllClinicsWithAdminAndActiveUsers() {
		List<ClinicListItem> rows = systemAdministration.getClinics(null);

		// Other tests share the database and may have left clinics behind, so check that ours are
		// there instead of counting every row.
		assertThat(rows).extracting(ClinicListItem::name).contains("Fodklinikken Aarhus", "Fodpleje Odense");
		ClinicListItem row = rowFor(rows, "Fodklinikken Aarhus");
		assertThat(row.adminName()).isEqualTo("Søren Kierkegaard");
		assertThat(row.userCount()).isEqualTo(2);
		assertThat(row.retentionYears()).isEqualTo(5);
	}

	/** Purpose: A clinic without an administrator yet is listed without a name and with no users. */
	@Test
	void clinicWithoutUsersHasNoAdmin() {
		ClinicListItem row = rowFor(systemAdministration.getClinics(null), "Fodpleje Odense");

		assertThat(row.adminName()).isNull();
		assertThat(row.userCount()).isZero();
		assertThat(row.state()).isEqualTo(Clinic.State.SETUP);
	}

	/** Purpose: The search matches part of the name and ignores upper and lower case. */
	@Test
	void searchMatchesPartOfNameIgnoringCase() {
		List<ClinicListItem> rows = systemAdministration.getClinics("aarhus");

		assertThat(rows).extracting(ClinicListItem::name).containsExactly("Fodklinikken Aarhus");
	}

	/** Purpose: A search with only spaces counts as no search, so every clinic is listed. */
	@Test
	void blankSearchListsAll() {
		List<ClinicListItem> rows = systemAdministration.getClinics("   ");

		assertThat(rows).extracting(ClinicListItem::name).contains("Fodklinikken Aarhus", "Fodpleje Odense");
	}
}
