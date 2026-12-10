package journal.model.organisation;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.LocalDate;
import org.junit.jupiter.api.Test;

class ClinicTest {

	// ---------------------------------------------------------------------------
	// Tests
	// ---------------------------------------------------------------------------

	/**
	 * Purpose: The retention period is counted in calendar years, not as a number of days, so a leap
	 * day in between does not move the deletion date.
	 *
	 * <p>Five years from 1 March 2023 crosses 29 February 2024 and 2028. Counted as 5 × 365 days it
	 * would land on 28 February 2028; the expected deletion date is 1 March 2028.
	 */
	@Test
	void deletionDateHandlesLeapYears() {
		Clinic clinic = new Clinic("K", null, null, 5);

		assertThat(clinic.deletionDate(LocalDate.of(2023, 3, 1))).isEqualTo(LocalDate.of(2028, 3, 1));
	}

	/**
	 * Purpose: A retention period that starts on a leap day still gives a valid deletion date, so a
	 * patient last seen on 29 February is not left without one.
	 *
	 * <p>29 February 2029 does not exist, so the expected date is the last day of that February, 28
	 * February 2029.
	 */
	@Test
	void leapDayMovesToEndOfFebruary() {
		Clinic clinic = new Clinic("K", null, null, 5);

		assertThat(clinic.deletionDate(LocalDate.of(2024, 2, 29))).isEqualTo(LocalDate.of(2029, 2, 28));
	}

	/**
	 * Purpose: A patient's data expires on the deletion date itself, not the day after, so data is never
	 * kept one day longer than the retention period allows.
	 *
	 * <p>With seven years from 15 June 2020 the deletion date is 15 June 2027. The day before is not
	 * expired, while the day itself and every later day are.
	 */
	@Test
	void expiresOnAndAfterDeletionDate() {
		Clinic clinic = new Clinic("K", null, null, 7);
		LocalDate start = LocalDate.of(2020, 6, 15);

		assertThat(clinic.isExpired(start, LocalDate.of(2027, 6, 14))).isFalse();
		assertThat(clinic.isExpired(start, LocalDate.of(2027, 6, 15))).isTrue();
		assertThat(clinic.isExpired(start, LocalDate.of(2027, 7, 1))).isTrue();
	}

	/**
	 * Purpose: A clinic can only be created with a retention period of 5, 7 or 10 years, so a wrong
	 * value is caught when the clinic is created and not first when data is deleted.
	 *
	 * <p>1826 is five years in days, the mistake of passing days instead of years. The constructor must
	 * throw IllegalArgumentException.
	 */
	@Test
	void rejectsUnsupportedRetention() {
		assertThatThrownBy(() -> new Clinic("K", null, null, 1826)).isInstanceOf(IllegalArgumentException.class);
	}

	/**
	 * Purpose: Editing a clinic updates its name, contact details and retention period.
	 *
	 * <p>Starts with clinic "K" at 5 years retention and updates it to "Ny klinik" at 7 years. Both
	 * the new name and the new retention period must be stored.
	 */
	@Test
	void updateChangesDetails() {
		Clinic clinic = new Clinic("K", "Gade 1", "11 11 11 11", 5);

		clinic.update("Ny klinik", "Vej 2", "22 22 22 22", 7);

		assertThat(clinic.getName()).isEqualTo("Ny klinik");
		assertThat(clinic.getRetentionYears()).isEqualTo(7);
	}

	/**
	 * Purpose: An invalid retention period is refused, and nothing is changed.
	 *
	 * <p>Attempts to update clinic "K" to 6 years. Must throw {@code IllegalArgumentException} and
	 * leave the original name unchanged.
	 */
	@Test
	void updateRejectsInvalidRetention() {
		Clinic clinic = new Clinic("K", null, null, 5);

		assertThatThrownBy(() -> clinic.update("Ny", "Vej 2", null, 6)).isInstanceOf(IllegalArgumentException.class);
		assertThat(clinic.getName()).isEqualTo("K");
	}

	/**
	 * Purpose: A clinic can be deactivated once, but not twice.
	 *
	 * <p>Deactivates clinic "K" and verifies the state becomes {@code DEACTIVATED}. Calling
	 * {@code deactivate()} a second time must throw {@code IllegalStateException}.
	 */
	@Test
	void deactivateOnlyOnce() {
		Clinic clinic = new Clinic("K", null, null, 5);

		clinic.deactivate();

		assertThat(clinic.getState()).isEqualTo(Clinic.State.DEACTIVATED);
		assertThatThrownBy(clinic::deactivate).isInstanceOf(IllegalStateException.class);
	}

	/**
	 * Purpose: An invalid phone number is refused, and nothing is changed.
	 *
	 * <p>Calls {@code update} with a two-digit phone number {@code "22"}. Must throw
	 * {@code IllegalArgumentException} and leave the clinic's name as "K".
	 */
	@Test
	void updateRejectsInvalidPhone() {
		Clinic clinic = new Clinic("K", "Gade 1", null, 5);

		assertThatThrownBy(() -> clinic.update("Ny", "Vej 2", "22", 5)).isInstanceOf(IllegalArgumentException.class);
		assertThat(clinic.getName()).isEqualTo("K");
	}
}
