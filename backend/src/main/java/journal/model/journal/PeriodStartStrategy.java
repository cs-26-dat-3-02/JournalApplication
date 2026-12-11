package journal.model.journal;

import java.time.LocalDate;

/**
 * Strategy for computing the inclusive start date of a journal period relative to a reference date.
 */
@FunctionalInterface
public interface PeriodStartStrategy {

	/**
	 * Computes the earliest consultation date included in the period.
	 *
	 * @param today the reference date to count back from
	 * @return the inclusive start date
	 */
	LocalDate startDate(LocalDate today);
}
