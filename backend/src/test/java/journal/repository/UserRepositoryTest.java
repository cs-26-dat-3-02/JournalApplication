package journal.repository;

import journal.TestcontainersConfiguration;
import journal.model.organisation.Clinic;
import journal.model.organisation.UserAccount;

import static org.assertj.core.api.Assertions.assertThat;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase;
import org.springframework.boot.jpa.test.autoconfigure.TestEntityManager;
import org.springframework.context.annotation.Import;
import java.time.LocalDate;

@DataJpaTest(properties = "spring.jpa.show-sql=true")
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
@Import(TestcontainersConfiguration.class)
class UserRepositoryTest {

        @Autowired
        private UserRepository users;

        @Autowired
        private ClinicRepository clinics;

        @Autowired
        private TestEntityManager em;

        @Test // save user then fetch
        void saveAndFetchUser() {
                // Opret og gem en klinik først
                Clinic savedClinic = clinics.save(new Clinic(
                                "Fodklinikken Aarhus", "Strøget 1", "12345678", 5));
                em.flush();
                em.clear();

                // Opret en FCP knyttet til klinikken
                UserAccount newUser = new UserAccount(
                                savedClinic.getId(),
                                UserAccount.Role.FCP,
                                UserAccount.State.ACTIVE,
                                "anna@fodklinik.dk",
                                UserAccount.hashPassword("securePassword123"),
                                "Anna",
                                "Hansen",
                                "Testergade 1",
                                "12345678",
                                LocalDate.of(2007, 12, 3),
                                10000,
                                UserAccount.EmploymentState.EMPLOYED);

                UserAccount savedUser = users.save(newUser);
                em.flush();
                em.clear();

                UserAccount fetchedUser = users.findById(savedUser.getId()).orElseThrow();

                assertThat(fetchedUser.getFirstName()).isEqualTo("Anna");
                assertThat(fetchedUser.getLastName()).isEqualTo("Hansen");
                assertThat(fetchedUser.getRole()).isEqualTo(UserAccount.Role.FCP);
                assertThat(fetchedUser.getEmail()).isEqualTo("anna@fodklinik.dk");
                assertThat(fetchedUser.verifyPassword("securePassword123")).isTrue();
        }
}
