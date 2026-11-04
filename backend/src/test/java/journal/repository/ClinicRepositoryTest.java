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

	// ---------------------------------------------------------------------------
	// Tests
	// ---------------------------------------------------------------------------

	/**
	 * Purpose: A clinic survives the round trip to Postgres and back with its values intact, which
	 * shows that the annotations on Clinic match the clinic table.
	 *
	 * <p>flush writes the clinic to the database and clear empties Hibernate's cache, so findById has
	 * to read the row again instead of returning the object it already has. A new clinic starts in
	 * SETUP.
	 */
	@Test
	void savesAndFetchesClinic() {
		Clinic saved = clinics.save(new Clinic("Fodklinikken", "Hovedgaden 1", "12345678", 5));
		em.flush();
		em.clear();

		Clinic fetched = clinics.findById(saved.getId()).orElseThrow();

		assertThat(fetched.getName()).isEqualTo("Fodklinikken");
		assertThat(fetched.getState()).isEqualTo(Clinic.State.SETUP);
		assertThat(fetched.getRetentionYears()).isEqualTo(5);
	}

	/**
	 * Purpose: Searching clinics by name finds part of the name regardless of case, so the system
	 * administrator finds "Fodklinikken Aarhus" by typing "fodklinik".
	 *
	 * <p>findByNameContainingIgnoreCase is a derived query Spring Data writes from the method name. Of
	 * two clinics, only the one whose name contains the search text is expected.
	 */
	@Test
	void findsClinicsByNameIgnoringCase() {
		clinics.save(new Clinic("Fodklinikken Aarhus", null, null, 10));
		clinics.save(new Clinic("Tandlægen", null, null, 10));

		assertThat(clinics.findByNameContainingIgnoreCase("fodklinik"))
				.extracting(Clinic::getName)
				.containsExactly("Fodklinikken Aarhus");
	}
}
