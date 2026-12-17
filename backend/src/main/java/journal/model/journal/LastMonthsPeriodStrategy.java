package journal.model.journal;

import java.time.LocalDate;
import java.util.Objects;

/** Strategy that includes consultations within the last {@code months} calendar months. */
public final class LastMonthsPeriodStrategy implements PeriodStartStrategy {

	private final int months;

	public LastMonthsPeriodStrategy(int months) {
		if (months <= 0) {
			throw new IllegalArgumentException("Months must be positive");
		}
		this.months = months;
	}

	@Override
	public LocalDate startDate(LocalDate today) {
		return Objects.requireNonNull(today, "today must not be null").minusMonths(months);
	}
}
