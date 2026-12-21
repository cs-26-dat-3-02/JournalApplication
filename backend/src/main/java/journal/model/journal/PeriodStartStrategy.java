package journal.model.journal;

import java.time.LocalDate;

/**
 * Strategy for deciding how far back in time the combined journal should look.
 *
 * <p>Instead of hardcoding all date rules inside {@code Patient} or a {@code switch} statement,
 * each time filter (e.g., all history, last 3 months, last year, or a custom span) provides its
 * own implementation of {@link #startDate(LocalDate)}.
 *
 * <p>This is the Strategy pattern. {@code Patient.getCombinedJournal} uses the interface without
 * knowing which period it got, and {@link JournalPeriod} lists the periods the app offers. A new
 * period is added there, without changing {@code Patient}.
 */
@FunctionalInterface
public interface PeriodStartStrategy {

	/**
	 * Returns the earliest consultation date to include when filtering from {@code today}.
	 *
	 * @param today the current date to count back from
	 * @return the earliest date included in the combined journal
	 */
	LocalDate startDate(LocalDate today);
}
