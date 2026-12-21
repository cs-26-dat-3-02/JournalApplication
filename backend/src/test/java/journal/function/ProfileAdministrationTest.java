package journal.function;

import static org.junit.jupiter.api.Assertions.*;

import jakarta.persistence.EntityManager;
import java.time.LocalDate;
import journal.TestcontainersConfiguration;
import journal.model.Language;
import journal.model.organisation.Clinic;
import journal.model.organisation.Preferences;
import journal.model.organisation.UserAccount;
import journal.repository.ClinicRepository;
import journal.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.transaction.annotation.Transactional;

/**
 * Runs ProfileAdministration against a real Postgres. Each test starts with the clinic Fodklinikken
 * Aarhus and its active administrator Søren Kierkegaard, admin@fodklinik.dk with the password
 * AdminPass123!, and is rolled back afterwards.
 */
@SpringBootTest
@Import(TestcontainersConfiguration.class)
@Transactional
class ProfileAdministrationTest {

	@Autowired
	private ProfileAdministration profileAdministration;

	@Autowired
	private UserRepository userRepository;

	@Autowired
	private ClinicRepository clinicRepository;

	@Autowired
	private EntityManager em;

	private Clinic savedClinic;
	private UserAccount savedAdmin;

	@BeforeEach
	void setUp() {
		savedClinic = clinicRepository.save(new Clinic("Fodklinikken Aarhus", "Strøget 1", "12345678", 5));

		savedAdmin = userRepository.save(new UserAccount(
				savedClinic.getId(),
				UserAccount.Role.CLINIC_ADMIN,
				UserAccount.State.ACTIVE,
				"admin@fodklinik.dk",
				UserAccount.hashPassword("AdminPass123!"),
				"Søren",
				"Kierkegaard",
				"Adminvej 1",
				"87654321",
				LocalDate.of(1985, 5, 5),
				15,
				UserAccount.EmploymentState.EMPLOYED));

		em.flush();
		em.clear();
	}

	// ---------------------------------------------------------------------------
	// Tests
	// ---------------------------------------------------------------------------

	@Nested
	class ChangePasswordTests {

		/**
		 * Purpose: Changing the password replaces the stored hash, so the new password works and the
		 * old one stops working. If the old one kept working, changing a leaked password would not
		 * help.
		 *
		 * <p>Søren changes AdminPass123! to NewSecurePass123!. After the persistence context is
		 * cleared, his row must accept the new password and reject the old.
		 */
		@Test
		void changesPasswordWhenCurrentPasswordIsCorrect() {
			profileAdministration.updatePassword(savedAdmin.getUserData(), "AdminPass123!", "NewSecurePass123!");
			em.flush();
			em.clear();

			UserAccount updated =
					userRepository.findByEmail("admin@fodklinik.dk").orElseThrow();
			assertTrue(updated.verifyPassword("NewSecurePass123!"));
			assertFalse(updated.verifyPassword("AdminPass123!"));
		}

		/**
		 * Purpose: The password can only be changed by someone who knows the current one, so a person
		 * who finds a logged-in session cannot take over the account.
		 *
		 * <p>Søren gives WrongPassword123! as his current password. ProfileAdministration must throw
		 * IllegalArgumentException with the message "Password is incorrect", and his row must still
		 * accept AdminPass123!.
		 */
		@Test
		void throwsWhenCurrentPasswordIsIncorrect() {
			IllegalArgumentException ex = assertThrows(
					IllegalArgumentException.class,
					() -> profileAdministration.updatePassword(
							savedAdmin.getUserData(), "WrongPassword123!", "NewSecurePass123!"));

			assertEquals("Password is incorrect", ex.getMessage());

			em.flush();
			em.clear();
			UserAccount unchanged =
					userRepository.findByEmail("admin@fodklinik.dk").orElseThrow();
			assertTrue(unchanged.verifyPassword("AdminPass123!"));
		}

		/**
		 * Purpose: A missing current password is treated as a wrong one and not as a
		 * NullPointerException, so the user gets the usual message instead of a server error.
		 *
		 * <p>Søren gives null as his current password. jBCrypt hashes null as the text "null", so
		 * UserAccount.verifyPassword returns false and ProfileAdministration must throw
		 * IllegalArgumentException with the message "Password is incorrect".
		 */
		@Test
		void throwsWhenCurrentPasswordIsNull() {
			IllegalArgumentException ex = assertThrows(
					IllegalArgumentException.class,
					() -> profileAdministration.updatePassword(savedAdmin.getUserData(), null, "NewSecurePass123!"));

			assertEquals("Password is incorrect", ex.getMessage());
		}

		/**
		 * Purpose: A password can only be changed for a user who exists in the database, so a session
		 * that outlived its user cannot change anything.
		 *
		 * <p>The caller is a clinic administrator built in memory with ghost@fodklinik.dk but never
		 * saved. AccessControl.findUser must throw IllegalArgumentException with the message "User not
		 * found".
		 */
		@Test
		void throwsWhenUserDoesNotExistInDatabase() {
			UserAccount ghostUser = new UserAccount(
					savedClinic.getId(),
					UserAccount.Role.CLINIC_ADMIN,
					UserAccount.State.ACTIVE,
					"ghost@fodklinik.dk",
					UserAccount.hashPassword("AdminPass123!"),
					"Ghost",
					"User",
					"Ingenvej 1",
					"11223344",
					LocalDate.of(1990, 1, 1),
					15,
					UserAccount.EmploymentState.EMPLOYED);

			IllegalArgumentException ex = assertThrows(
					IllegalArgumentException.class,
					() -> profileAdministration.updatePassword(
							ghostUser.getUserData(), "AdminPass123!", "NewSecurePass123!"));

			assertEquals("User not found", ex.getMessage());
		}
	}

	@Nested
	class PreferencesTests {

		/**
		 * Purpose: The preferences a user saves are the ones the app gets back at the next login.
		 * Otherwise the user would have to choose language and text size again every time.
		 *
		 * <p>Søren saves English, extra large text and 30 minutes. After the persistence context is
		 * cleared, the same three values must be read from his row.
		 */
		@Test
		void returnsSavedPreferences() {
			Preferences preferences = new Preferences(Language.EN, UserAccount.TextSize.EXTRA_LARGE, 30);

			profileAdministration.updatePreferences(savedAdmin.getUserData(), preferences);
			em.flush();
			em.clear();

			assertEquals(preferences, profileAdministration.getPreferences(savedAdmin.getUserData()));
		}

		/**
		 * Purpose: The screen also locks for a user who has never chosen a lock time, so an unattended
		 * tablet does not stay open.
		 *
		 * <p>The practitioner is saved with null as the lock time, which the database allows. The
		 * preferences must be Danish, normal text and 15 minutes.
		 */
		@Test
		void locksAfterFifteenMinutesByDefault() {
			UserAccount practitioner = userRepository.save(new UserAccount(
					savedClinic.getId(),
					UserAccount.Role.FCP,
					UserAccount.State.ACTIVE,
					"fcp@fodklinik.dk",
					UserAccount.hashPassword("AdminPass123!"),
					"Karen",
					"Blixen",
					"Rungstedvej 1",
					"11223344",
					LocalDate.of(1985, 4, 17),
					null,
					UserAccount.EmploymentState.EMPLOYED));
			em.flush();
			em.clear();

			assertEquals(
					new Preferences(Language.DA, UserAccount.TextSize.NORMAL, 15),
					profileAdministration.getPreferences(practitioner.getUserData()));
		}
	}
}
