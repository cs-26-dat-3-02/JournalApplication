package journal.function;

import static org.junit.jupiter.api.Assertions.*;

import jakarta.persistence.EntityManager;
import java.time.LocalDate;
import journal.TestcontainersConfiguration;
import journal.model.organisation.Clinic;
import journal.model.organisation.LoginRequest;
import journal.model.organisation.RegisterRequest;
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
 * Runs AccessControl against a real Postgres. Each test starts with the clinic Fodklinikken Aarhus
 * and its active administrator Søren Kierkegaard, admin@fodklinik.dk with the password
 * AdminPass123!, and is rolled back afterwards.
 */
@SpringBootTest
@Import(TestcontainersConfiguration.class)
@Transactional
class AccessControlTest {

	@Autowired
	private AccessControl accessControl;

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
	class RegisterTests {

		/**
		 * Purpose: A new user is created in the clinic of the administrator who registers them, as an
		 * active, employed user whose password works for login. Taking the clinic from the caller and
		 * not from the request is what keeps an administrator from adding staff to another clinic.
		 *
		 * <p>Søren registers Anna Hansen as a practitioner (FCP); the request names no clinic. After
		 * the persistence context is cleared, the row found by her email must have the id register
		 * returned, Fodklinikken Aarhus as clinic, the role FCP, the states ACTIVE and EMPLOYED, her
		 * name, and a password hash that accepts SecurePass123!.
		 */
		@Test
		void registersUserInRealDatabaseWithCallerClinic() {
			RegisterRequest request = new RegisterRequest(
					UserAccount.Role.FCP,
					"anna@fodklinik.dk",
					"SecurePass123!",
					"Anna",
					"Hansen",
					"Testergade 1",
					"12345678",
					LocalDate.of(1996, 8, 21),
					15);

			UserAccount registered = accessControl.register(request, savedAdmin.getUserData());
			em.flush();
			em.clear();

			UserAccount fetched =
					userRepository.findByEmail("anna@fodklinik.dk").orElseThrow();
			assertEquals(registered.getId(), fetched.getId());
			assertEquals(savedClinic.getId(), fetched.getClinicId());
			assertEquals(UserAccount.Role.FCP, fetched.getRole());
			assertEquals(UserAccount.State.ACTIVE, fetched.getState());
			assertEquals(UserAccount.EmploymentState.EMPLOYED, fetched.getEmploymentState());
			assertEquals("Anna", fetched.getFirstName());
			assertEquals("Hansen", fetched.getLastName());
			assertTrue(fetched.verifyPassword("SecurePass123!"));
		}

		/**
		 * Purpose: A clinic administrator can only create users for the clinic. Without the check the
		 * database rejected a system administrator with a clinic, and the API answered 500 instead of
		 * 400.
		 *
		 * <p>Søren tries to register Anna Hansen as SYSTEM_ADMIN. Expected is an
		 * IllegalArgumentException, and Anna must not have been saved.
		 */
		@Test
		void clinicAdminCannotRegisterSystemAdmin() {
			RegisterRequest request = new RegisterRequest(
					UserAccount.Role.SYSTEM_ADMIN,
					"anna@fodklinik.dk",
					"SecurePass123!",
					"Anna",
					"Hansen",
					"Testergade 1",
					"12345678",
					LocalDate.of(1996, 8, 21),
					15);

			assertThrows(
					IllegalArgumentException.class, () -> accessControl.register(request, savedAdmin.getUserData()));

			assertTrue(userRepository.findByEmail("anna@fodklinik.dk").isEmpty());
		}

		/**
		 * Purpose: Only a caller who exists in the database can register users, because the new
		 * user's clinic is read from the caller's row. A session for a deleted user must not be able
		 * to create accounts.
		 *
		 * <p>The caller is a clinic administrator built in memory with missing@fodklinik.dk but never
		 * saved. AccessControl.findUser must throw IllegalArgumentException with the message "User not
		 * found", and Anna Hansen must not have been saved.
		 */
		@Test
		void throwsWhenCallerDoesNotExistInDatabase() {
			UserAccount ghostUser = new UserAccount(
					savedClinic.getId(),
					UserAccount.Role.CLINIC_ADMIN,
					UserAccount.State.ACTIVE,
					"missing@fodklinik.dk",
					UserAccount.hashPassword("AdminPass123!"),
					"Ghost",
					"User",
					"Ingenvej 1",
					"11223344",
					LocalDate.of(1990, 1, 1),
					15,
					UserAccount.EmploymentState.EMPLOYED);

			RegisterRequest request = new RegisterRequest(
					UserAccount.Role.FCP,
					"anna@fodklinik.dk",
					"SecurePass123!",
					"Anna",
					"Hansen",
					"Testergade 1",
					"12345678",
					LocalDate.of(1996, 8, 21),
					15);

			IllegalArgumentException ex = assertThrows(
					IllegalArgumentException.class, () -> accessControl.register(request, ghostUser.getUserData()));

			assertEquals("User not found", ex.getMessage());
			assertTrue(userRepository.findByEmail("anna@fodklinik.dk").isEmpty());
		}

		/**
		 * Purpose: AccessControl.register checks the fields itself and does not rely only on the
		 * controller's {@code @Valid}, so invalid user data never reaches the users table, whoever
		 * calls the service.
		 *
		 * <p>Every field is invalid: the email has no @, the password is three digits, the names,
		 * address and phone are empty, the date of birth is today and the lock time is 0.
		 * UserAccount.validateRegistration must throw IllegalArgumentException; the email is the first
		 * check that fails.
		 */
		@Test
		void throwsWhenRegistrationFieldsAreInvalid() {
			RegisterRequest invalid = new RegisterRequest(
					UserAccount.Role.FCP, "not-an-email", "123", "", "", "", "", LocalDate.now(), 0);

			assertThrows(
					IllegalArgumentException.class, () -> accessControl.register(invalid, savedAdmin.getUserData()));
		}
	}

	@Nested
	class LogInTests {

		/**
		 * Purpose: A user logs in with the email and password they were created with, which shows
		 * that the bcrypt hash stored in the database is the one login checks against.
		 *
		 * <p>Søren logs in with admin@fodklinik.dk and AdminPass123!. AccessControl.logIn must return
		 * his account, identified by its id.
		 */
		@Test
		void logsInWithRealDatabaseUser() {
			UserAccount loggedIn = accessControl.logIn(new LoginRequest("admin@fodklinik.dk", "AdminPass123!"));

			assertEquals(savedAdmin.getId(), loggedIn.getId());
		}

		/**
		 * Purpose: A wrong password is rejected, so knowing a user's email is not enough to log in as
		 * them.
		 *
		 * <p>Søren's email with the password WrongPass123!. AccessControl.logIn must throw
		 * IllegalArgumentException with the message "Login failed", which UserController answers
		 * with 401.
		 */
		@Test
		void throwsWithWrongPassword() {
			IllegalArgumentException ex = assertThrows(
					IllegalArgumentException.class,
					() -> accessControl.logIn(new LoginRequest("admin@fodklinik.dk", "WrongPass123!")));

			assertEquals("Login failed", ex.getMessage());
		}

		/**
		 * Purpose: An unknown email fails with the same message as a wrong password, so the login form
		 * cannot be used to find out which emails have an account.
		 *
		 * <p>missing@fodklinik.dk has no user. AccessControl.findUser must throw
		 * IllegalArgumentException with the message "Login failed", exactly as for a wrong password.
		 */
		@Test
		void throwsWithUnknownEmail() {
			IllegalArgumentException ex = assertThrows(
					IllegalArgumentException.class,
					() -> accessControl.logIn(new LoginRequest("missing@fodklinik.dk", "AdminPass123!")));

			assertEquals("Login failed", ex.getMessage());
		}

		/**
		 * Purpose: A login without a password is an ordinary failed login and not a
		 * NullPointerException, which would reach the user as a 500 instead of a 401.
		 *
		 * <p>Søren's email with a null password. jBCrypt hashes null as the text "null", so
		 * UserAccount.verifyPassword returns false and AccessControl.logIn must throw
		 * IllegalArgumentException.
		 */
		@Test
		void throwsWhenPasswordIsNull() {
			assertThrows(
					IllegalArgumentException.class,
					() -> accessControl.logIn(new LoginRequest("admin@fodklinik.dk", null)));
		}

		/**
		 * Purpose: Users whose password was set before the current password rules can still log in,
		 * because login only compares against the stored hash and does not apply the rules again.
		 * Otherwise tightening the rules would lock existing users out.
		 *
		 * <p>Gammel Bruger is saved with the password "kort", which has no digit, capital letter or
		 * special character and is shorter than 8. AccessControl.logIn must still return that
		 * account.
		 */
		@Test
		void logsInWithPasswordOutsideCurrentPolicy() {
			UserAccount legacy = userRepository.save(new UserAccount(
					savedClinic.getId(),
					UserAccount.Role.FCP,
					UserAccount.State.ACTIVE,
					"legacy@fodklinik.dk",
					UserAccount.hashPassword("kort"),
					"Gammel",
					"Bruger",
					"Gammelvej 1",
					"12345678",
					LocalDate.of(1980, 1, 1),
					15,
					UserAccount.EmploymentState.EMPLOYED));

			UserAccount loggedIn = accessControl.logIn(new LoginRequest("legacy@fodklinik.dk", "kort"));

			assertEquals(legacy.getId(), loggedIn.getId());
		}
	}
}
