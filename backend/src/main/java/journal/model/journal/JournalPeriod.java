package journal.model.journal;

import java.time.LocalDate;

/** How far back the combined journal reaches. */
public enum JournalPeriod {
	ALL,
	LAST_THREE_MONTHS,
	LAST_YEAR;

	/** The first date included in the period, counted back from {@code today}. */
	public LocalDate start(LocalDate today) {
		return switch (this) {
			case ALL -> LocalDate.MIN;
			case LAST_THREE_MONTHS -> today.minusMonths(3);
			case LAST_YEAR -> today.minusYears(1);
		};
	}
}
