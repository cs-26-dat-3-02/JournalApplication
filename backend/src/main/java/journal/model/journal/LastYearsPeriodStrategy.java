package journal.model.journal;

import java.time.LocalDate;
import java.util.Objects;

/** Strategy that includes consultations within the last {@code years} calendar years. */
public final class LastYearsPeriodStrategy implements PeriodStartStrategy {

	private final int years;

	public LastYearsPeriodStrategy(int years) {
		if (years <= 0) {
			throw new IllegalArgumentException("Years must be positive");
		}
		this.years = years;
	}

	@Override
	public LocalDate startDate(LocalDate today) {
		return Objects.requireNonNull(today, "today must not be null").minusYears(years);
	}
}
