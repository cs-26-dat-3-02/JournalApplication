package journal.function;

import jakarta.persistence.EntityManager;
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

import java.time.LocalDate;

import static org.junit.jupiter.api.Assertions.*;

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
        savedClinic = clinicRepository.save(new Clinic(
                "Fodklinikken Aarhus", "Strøget 1", "12345678", 5));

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

    @Nested
    class RegisterTests {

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
                    15
            );

            UserAccount registered = accessControl.register(request, savedAdmin.getUserData());
            em.flush();
            em.clear();

            UserAccount fetched = userRepository.findByEmail("anna@fodklinik.dk").orElseThrow();
            assertEquals(registered.getId(), fetched.getId());
            assertEquals(savedClinic.getId(), fetched.getClinicId());
            assertEquals(UserAccount.Role.FCP, fetched.getRole());
            assertEquals(UserAccount.State.ACTIVE, fetched.getState());
            assertEquals(UserAccount.EmploymentState.EMPLOYED, fetched.getEmploymentState());
            assertEquals("Anna", fetched.getFirstName());
            assertEquals("Hansen", fetched.getLastName());
            assertTrue(fetched.verifyPassword("SecurePass123!"));
        }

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
                    UserAccount.EmploymentState.EMPLOYED
            );

            RegisterRequest request = new RegisterRequest(
                    UserAccount.Role.FCP,
                    "anna@fodklinik.dk",
                    "SecurePass123!",
                    "Anna",
                    "Hansen",
                    "Testergade 1",
                    "12345678",
                    LocalDate.of(1996, 8, 21),
                    15
            );

            IllegalArgumentException ex = assertThrows(
                    IllegalArgumentException.class,
                    () -> accessControl.register(request, ghostUser.getUserData())
            );

            assertEquals("User credentials are incorrect", ex.getMessage());
            assertTrue(userRepository.findByEmail("anna@fodklinik.dk").isEmpty());
        }

        @Test
        void throwsWhenRegistrationFieldsAreInvalid() {
            RegisterRequest invalid = new RegisterRequest(
                    UserAccount.Role.FCP,
                    "not-an-email",
                    "123",
                    "",
                    "",
                    "",
                    "",
                    LocalDate.now(),
                    0
            );

            assertThrows(
                    IllegalArgumentException.class,
                    () -> accessControl.register(invalid, savedAdmin.getUserData())
            );
        }

        @Test
        void throwsWhenRegisteringSystemAdmin() {
            RegisterRequest request = new RegisterRequest(
                    UserAccount.Role.SYSTEM_ADMIN,
                    "anna@fodklinik.dk",
                    "SecurePass123!",
                    "Anna",
                    "Hansen",
                    "Testergade 1",
                    "12345678",
                    LocalDate.of(1996, 8, 21),
                    15
            );

            IllegalArgumentException ex = assertThrows(
                    IllegalArgumentException.class,
                    () -> accessControl.register(request, savedAdmin.getUserData())
            );

            assertEquals("Role not allowed", ex.getMessage());
            assertTrue(userRepository.findByEmail("anna@fodklinik.dk").isEmpty());
        }
    }

    @Nested
    class LogInTests {

        @Test
        void logsInWithRealDatabaseUser() {
            UserAccount loggedIn = accessControl.logIn(
                    new LoginRequest("admin@fodklinik.dk", "AdminPass123!")
            );

            assertEquals(savedAdmin.getId(), loggedIn.getId());
        }

        @Test
        void throwsWithWrongPassword() {
            IllegalArgumentException ex = assertThrows(
                    IllegalArgumentException.class,
                    () -> accessControl.logIn(new LoginRequest("admin@fodklinik.dk", "WrongPass123!"))
            );

            assertEquals("Login failed", ex.getMessage());
        }

        @Test
        void throwsWithUnknownEmailAndSameMessage() {
            IllegalArgumentException ex = assertThrows(
                    IllegalArgumentException.class,
                    () -> accessControl.logIn(new LoginRequest("missing@fodklinik.dk", "AdminPass123!"))
            );

            assertEquals("Login failed", ex.getMessage());
        }

        @Test
        void throwsWhenPasswordIsNull() {
            assertThrows(
                    IllegalArgumentException.class,
                    () -> accessControl.logIn(new LoginRequest("admin@fodklinik.dk", null))
            );
        }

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

    @Nested
    class ChangePasswordTests {

        @Test
        void changesPasswordWhenCurrentPasswordIsCorrect() {
            accessControl.changePassword(
                    savedAdmin.getUserData(),
                    "AdminPass123!",
                    "NewSecurePass123!"
            );
            em.flush();
            em.clear();

            UserAccount updated = userRepository.findByEmail("admin@fodklinik.dk").orElseThrow();
            assertTrue(updated.verifyPassword("NewSecurePass123!"));
            assertFalse(updated.verifyPassword("AdminPass123!"));
        }

        @Test
        void throwsWhenCurrentPasswordIsIncorrect() {
            IllegalArgumentException ex = assertThrows(
                    IllegalArgumentException.class,
                    () -> accessControl.changePassword(
                            savedAdmin.getUserData(),
                            "WrongPassword123!",
                            "NewSecurePass123!"
                    )
            );

            assertEquals("Current password is incorrect", ex.getMessage());

            em.flush();
            em.clear();
            UserAccount unchanged = userRepository.findByEmail("admin@fodklinik.dk").orElseThrow();
            assertTrue(unchanged.verifyPassword("AdminPass123!"));
        }

        @Test
        void throwsWhenCurrentPasswordIsNull() {
            IllegalArgumentException ex = assertThrows(
                    IllegalArgumentException.class,
                    () -> accessControl.changePassword(
                            savedAdmin.getUserData(),
                            null,
                            "NewSecurePass123!"
                    )
            );

            assertEquals("Current password is incorrect", ex.getMessage());
        }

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
                    UserAccount.EmploymentState.EMPLOYED
            );

            IllegalArgumentException ex = assertThrows(
                    IllegalArgumentException.class,
                    () -> accessControl.changePassword(
                            ghostUser.getUserData(),
                            "AdminPass123!",
                            "NewSecurePass123!"
                    )
            );

            assertEquals("User not found", ex.getMessage());
        }
    }
}