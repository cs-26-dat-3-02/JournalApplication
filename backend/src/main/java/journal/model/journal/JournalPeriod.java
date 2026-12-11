package journal.model.journal;

import java.time.LocalDate;

/**
 * Named time spans offered in the combined journal. Each constant delegates its cutoff date
 * calculation to a {@link PeriodStartStrategy}.
 */
public enum JournalPeriod implements PeriodStartStrategy {
	ALL(new AllHistoryPeriodStrategy()),
	LAST_THREE_MONTHS(new LastMonthsPeriodStrategy(3)),
	LAST_YEAR(new LastYearsPeriodStrategy(1));

	private final PeriodStartStrategy strategy;

	JournalPeriod(PeriodStartStrategy strategy) {
		this.strategy = strategy;
	}

	/** The first date included in the period, counted back from {@code today}. */
	public LocalDate start(LocalDate today) {
		return startDate(today);
	}

	@Override
	public LocalDate startDate(LocalDate today) {
		return strategy.startDate(today);
	}
}
