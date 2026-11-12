package journal.model.organisation;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.LocalDate;
import org.junit.jupiter.api.Test;

class ClinicTest {

	@Test
	void deletionDateHandlesLeapYears() {
		Clinic clinic = new Clinic("K", null, null, 5);

		assertThat(clinic.deletionDate(LocalDate.of(2023, 3, 1))).isEqualTo(LocalDate.of(2028, 3, 1));
	}

	@Test
	void leapDayMovesToEndOfFebruary() {
		Clinic clinic = new Clinic("K", null, null, 5);

		assertThat(clinic.deletionDate(LocalDate.of(2024, 2, 29))).isEqualTo(LocalDate.of(2029, 2, 28));
	}

	@Test
	void expiresOnAndAfterDeletionDate() {
		Clinic clinic = new Clinic("K", null, null, 7);
		LocalDate start = LocalDate.of(2020, 6, 15);

		assertThat(clinic.isExpired(start, LocalDate.of(2027, 6, 14))).isFalse();
		assertThat(clinic.isExpired(start, LocalDate.of(2027, 6, 15))).isTrue();
		assertThat(clinic.isExpired(start, LocalDate.of(2027, 7, 1))).isTrue();
	}

	@Test
	void rejectsUnsupportedRetention() {
		assertThatThrownBy(() -> new Clinic("K", null, null, 1826)).isInstanceOf(IllegalArgumentException.class);
	}
}
