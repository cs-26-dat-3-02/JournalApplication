package journal.repository;

import static org.assertj.core.api.Assertions.assertThat;

import journal.TestcontainersConfiguration;
import journal.model.organisation.Clinic;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase;
import org.springframework.boot.jpa.test.autoconfigure.TestEntityManager;
import org.springframework.context.annotation.Import;

@DataJpaTest(properties = "spring.jpa.show-sql=true")
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
@Import(TestcontainersConfiguration.class)
class ClinicRepositoryTest {

	@Autowired
	private ClinicRepository clinics;

	@Autowired
	private TestEntityManager em;

	@Test
	void savesAndFetchesClinic() {
		Clinic saved =
				clinics.save(new Clinic("Fodklinikken", "Hovedgaden 1", "12345678", Clinic.RetentionPeriod.FIVE_YEARS));
		em.flush();
		em.clear();

		Clinic fetched = clinics.findById(saved.getId()).orElseThrow();

		assertThat(fetched.getName()).isEqualTo("Fodklinikken");
		assertThat(fetched.getState()).isEqualTo(Clinic.State.SETUP);
		assertThat(fetched.getRetentionPeriod()).isEqualTo(Clinic.RetentionPeriod.FIVE_YEARS);
	}

	@Test
	void findsClinicsByNameIgnoringCase() {
		clinics.save(new Clinic("Fodklinikken Aarhus", null, null, Clinic.RetentionPeriod.TEN_YEARS));
		clinics.save(new Clinic("Tandlægen", null, null, Clinic.RetentionPeriod.TEN_YEARS));

		assertThat(clinics.findByNameContainingIgnoreCase("fodklinik"))
				.extracting(Clinic::getName)
				.containsExactly("Fodklinikken Aarhus");
	}
}
