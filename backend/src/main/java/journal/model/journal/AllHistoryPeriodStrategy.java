package journal.model.journal;

import java.time.LocalDate;

/** Strategy that includes every consultation regardless of date. */
public final class AllHistoryPeriodStrategy implements PeriodStartStrategy {

	@Override
	public LocalDate startDate(LocalDate today) {
		return LocalDate.MIN;
	}
}
