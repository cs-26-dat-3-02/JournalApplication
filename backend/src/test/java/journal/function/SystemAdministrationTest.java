package journal.function;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import jakarta.persistence.EntityManager;
import java.time.LocalDate;
import java.util.List;
import journal.TestcontainersConfiguration;
import journal.model.organisation.Clinic;
import journal.model.organisation.ClinicData;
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

	// ---------------------------------------------------------------------------
	// Helpers
	// ---------------------------------------------------------------------------

	/**
	 * Sets up two clinics: Aarhus with an administrator, an active practitioner, and one who has
	 * left; Odense with no users yet.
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

	/** Saves a user in {@code clinic}; only the fields the tests check vary. */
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

	/** Creates "Fodklinikken Nord" with {@code email} and {@code password} for its administrator. */
	private Clinic createNord(String email, String password) {
		return systemAdministration.createClinic(
				new ClinicData("Fodklinikken Nord", "Nørregade 3, 9000 Aalborg", "98 12 34 56", null),
				10,
				"Karen",
				"Blixen",
				email,
				password);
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
		assertThat(row.phone()).isEqualTo("12345678");
		assertThat(row.adminName()).isEqualTo("Søren Kierkegaard");
		assertThat(row.userCount()).isEqualTo(2);
		assertThat(row.retentionYears()).isEqualTo(5);
	}

	/**
	 * Purpose: A clinic without an administrator yet is listed without a name and with no users.
	 *
	 * <p>Odense has no saved users. Its list row must have {@code adminName == null}, user count 0
	 * and state {@code SETUP}.
	 */
	@Test
	void clinicWithoutUsersHasNoAdmin() {
		ClinicListItem row = rowFor(systemAdministration.getClinics(null), "Fodpleje Odense");

		assertThat(row.adminName()).isNull();
		assertThat(row.userCount()).isZero();
		assertThat(row.state()).isEqualTo(Clinic.State.SETUP);
	}

	/**
	 * Purpose: The search matches part of the name and ignores upper and lower case.
	 *
	 * <p>Searches for lowercase {@code "aarhus"}. Expected is only "Fodklinikken Aarhus".
	 */
	@Test
	void searchMatchesPartOfNameIgnoringCase() {
		List<ClinicListItem> rows = systemAdministration.getClinics("aarhus");

		assertThat(rows).extracting(ClinicListItem::name).containsExactly("Fodklinikken Aarhus");
	}

	/**
	 * Purpose: A search with only spaces counts as no search, so every clinic is listed.
	 *
	 * <p>Searches for {@code "   "}. Both seeded clinics must be returned.
	 */
	@Test
	void blankSearchListsAll() {
		List<ClinicListItem> rows = systemAdministration.getClinics("   ");

		assertThat(rows).extracting(ClinicListItem::name).contains("Fodklinikken Aarhus", "Fodpleje Odense");
	}

	/**
	 * Purpose: A new clinic is saved with its own details, starts in setup, and gets its first
	 * administrator, who can log in with the password the system administrator chose.
	 *
	 * <p>Creates "Fodklinikken Nord" with retention 10 and admin {@code karen@nord.dk}. After
	 * flushing, both the clinic and the {@code CLINIC_ADMIN} account must be stored with matching
	 * details and password.
	 */
	@Test
	void createsClinicWithAdministrator() {
		Clinic clinic = createNord("karen@nord.dk", "Hemmelig1!");
		em.flush();
		em.clear();

		Clinic saved = clinicRepository.findById(clinic.getId()).orElseThrow();
		assertThat(saved.getName()).isEqualTo("Fodklinikken Nord");
		assertThat(saved.getAddress()).isEqualTo("Nørregade 3, 9000 Aalborg");
		assertThat(saved.getPhone()).isEqualTo("98 12 34 56");
		assertThat(saved.getRetentionYears()).isEqualTo(10);
		assertThat(saved.getState()).isEqualTo(Clinic.State.SETUP);

		UserAccount admin = userRepository.findByEmail("karen@nord.dk").orElseThrow();
		assertThat(admin.getClinicId()).isEqualTo(clinic.getId());
		assertThat(admin.getRole()).isEqualTo(UserAccount.Role.CLINIC_ADMIN);
		assertThat(admin.verifyPassword("Hemmelig1!")).isTrue();
	}

	/**
	 * Purpose: The new clinic shows up in the list with its administrator and one user.
	 *
	 * <p>Creates "Fodklinikken Nord" and searches for {@code "nord"}. The row must show "Karen
	 * Blixen" and a user count of 1.
	 */
	@Test
	void createdClinicIsListed() {
		createNord("karen@nord.dk", "Hemmelig1!");

		ClinicListItem row = rowFor(systemAdministration.getClinics("nord"), "Fodklinikken Nord");

		assertThat(row.adminName()).isEqualTo("Karen Blixen");
		assertThat(row.userCount()).isEqualTo(1);
	}

	/**
	 * Purpose: An e-mail that already belongs to a user is refused, and no clinic is created, so the
	 * system administrator can try again with another address.
	 *
	 * <p>Attempts to create "Fodklinikken Nord" with Aarhus's existing admin e-mail. Must throw
	 * {@code IllegalStateException} and leave no clinic saved.
	 */
	@Test
	void takenEmailIsRefused() {
		assertThatThrownBy(() -> createNord("admin@aarhus.dk", "Hemmelig1!")).isInstanceOf(IllegalStateException.class);

		assertThat(clinicRepository.findByNameContainingIgnoreCase("Fodklinikken Nord"))
				.isEmpty();
	}

	/**
	 * Purpose: E-mail uniqueness ignores upper and lower case, matching the database index.
	 *
	 * <p>Uses {@code "Admin@Aarhus.dk"} while {@code "admin@aarhus.dk"} already exists. Must throw
	 * {@code IllegalStateException} and leave no clinic saved.
	 */
	@Test
	void takenEmailIsRefusedIgnoringCase() {
		assertThatThrownBy(() -> createNord("Admin@Aarhus.dk", "Hemmelig1!")).isInstanceOf(IllegalStateException.class);

		assertThat(clinicRepository.findByNameContainingIgnoreCase("Fodklinikken Nord"))
				.isEmpty();
	}

	/**
	 * Purpose: A weak password is refused before anything is saved.
	 *
	 * <p>Attempts to create "Fodklinikken Nord" with password {@code "kort"}. Must throw
	 * {@code IllegalArgumentException} without saving the clinic or administrator.
	 */
	@Test
	void weakPasswordIsRefused() {
		assertThatThrownBy(() -> createNord("karen@nord.dk", "kort")).isInstanceOf(IllegalArgumentException.class);

		assertThat(clinicRepository.findByNameContainingIgnoreCase("Fodklinikken Nord"))
				.isEmpty();
		assertThat(userRepository.existsByEmailIgnoreCase("karen@nord.dk")).isFalse();
	}

	/**
	 * Purpose: A clinic without an address is refused.
	 *
	 * <p>Passes an empty address string to {@code createClinic}. Must throw
	 * {@code IllegalArgumentException}.
	 */
	@Test
	void missingAddressIsRefused() {
		assertThatThrownBy(() -> systemAdministration.createClinic(
						new ClinicData("Uden adresse", "", null, null),
						5,
						"Karen",
						"Blixen",
						"karen@nord.dk",
						"Hemmelig1!"))
				.isInstanceOf(IllegalArgumentException.class);
	}

	/**
	 * Purpose: A retention period other than 5, 7 or 10 years is refused, and no administrator is
	 * created.
	 *
	 * <p>Passes 6 years to {@code createClinic}. Must throw {@code IllegalArgumentException} and not
	 * create {@code karen@nord.dk}.
	 */
	@Test
	void invalidRetentionIsRefused() {
		assertThatThrownBy(() -> systemAdministration.createClinic(
						new ClinicData("Forkert", "Vej 1", null, null),
						6,
						"Karen",
						"Blixen",
						"karen@nord.dk",
						"Hemmelig1!"))
				.isInstanceOf(IllegalArgumentException.class);

		assertThat(userRepository.existsByEmailIgnoreCase("karen@nord.dk")).isFalse();
	}

	/**
	 * Purpose: Editing a clinic saves its new details.
	 *
	 * <p>Updates Aarhus with a new name, address, phone and 10-year retention. After flushing, the
	 * stored clinic must hold the updated values.
	 */
	@Test
	void editSavesNewDetails() {
		systemAdministration.editClinic(
				aarhus, new ClinicData("Fodklinikken Aarhus Nord", "Ny vej 5, 8200 Aarhus N", "86 00 00 00", null), 10);
		em.flush();
		em.clear();

		Clinic saved = clinicRepository.findById(aarhus.getId()).orElseThrow();
		assertThat(saved.getName()).isEqualTo("Fodklinikken Aarhus Nord");
		assertThat(saved.getAddress()).isEqualTo("Ny vej 5, 8200 Aarhus N");
		assertThat(saved.getRetentionYears()).isEqualTo(10);
	}

	/**
	 * Purpose: Invalid details are refused, and the clinic keeps its old details.
	 *
	 * <p>Calls {@code editClinic} on Aarhus with an empty name. Must throw
	 * {@code IllegalArgumentException} while keeping the original name in the database.
	 */
	@Test
	void editRejectsInvalidDetails() {
		assertThatThrownBy(() -> systemAdministration.editClinic(aarhus, new ClinicData("", "Vej 1", null, null), 5))
				.isInstanceOf(IllegalArgumentException.class);
		em.clear();

		assertThat(clinicRepository.findById(aarhus.getId()).orElseThrow().getName())
				.isEqualTo("Fodklinikken Aarhus");
	}

	/**
	 * Purpose: A deactivated clinic is saved as deactivated and shows so in the list.
	 *
	 * <p>Deactivates Aarhus and flushes. Both the stored entity and the row from {@code getClinics}
	 * must report {@code Clinic.State.DEACTIVATED}.
	 */
	@Test
	void deactivateSavesState() {
		systemAdministration.deactivateClinic(aarhus);
		em.flush();
		em.clear();

		assertThat(clinicRepository.findById(aarhus.getId()).orElseThrow().getState())
				.isEqualTo(Clinic.State.DEACTIVATED);
		assertThat(rowFor(systemAdministration.getClinics(null), "Fodklinikken Aarhus")
						.state())
				.isEqualTo(Clinic.State.DEACTIVATED);
	}

	/**
	 * Purpose: Deactivating a clinic twice is refused, so a double click does not hide a mistake.
	 *
	 * <p>Deactivates Aarhus once and then calls {@code deactivateClinic} again. The second call must
	 * throw {@code IllegalStateException}.
	 */
	@Test
	void deactivateTwiceIsRefused() {
		systemAdministration.deactivateClinic(aarhus);

		assertThatThrownBy(() -> systemAdministration.deactivateClinic(aarhus))
				.isInstanceOf(IllegalStateException.class);
	}
}
