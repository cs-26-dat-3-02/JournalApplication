package journal.model.journal;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.LocalDate;
import journal.model.FileReference;
import journal.model.JournalField;
import journal.model.Language;
import journal.model.organisation.Clinic;
import journal.model.organisation.FootCarePractitioner;
import journal.model.organisation.Patient;
import org.junit.jupiter.api.Test;

class JournalPeriodStrategyTest {

	// ---------------------------------------------------------------------------
	// Helpers
	// ---------------------------------------------------------------------------

	private static Patient activePatientWithApprovedNote(String subjectiveText) {
		Clinic clinic = new Clinic("K", null, null, 5);
		Patient patient = new Patient(clinic, "Anna", "Testesen", "12345678", "");
		patient.registerConsent(new FileReference("consents/sig.png"), Language.DA, "Samtykketekst", null);
		JournalNote note = patient.createJournalNote(new FootCarePractitioner() {});
		note.editDraftText(JournalField.SUBJECTIVE, subjectiveText);
		note.approve();
		return patient;
	}

	// ---------------------------------------------------------------------------
	// Tests
	// ---------------------------------------------------------------------------

	/**
	 * Purpose: Each built-in JournalPeriod constant must compute the expected start date via its
	 * PeriodStartStrategy, so filtering the combined journal shows the right consultations.
	 *
	 * <p>Uses 2026-12-11 as reference date. ALL must return LocalDate.MIN, LAST_THREE_MONTHS must
	 * return 2026-09-11, and LAST_YEAR must return 2025-12-11.
	 */
	@Test
	void journalPeriodsDelegateToTheirStrategies() {
		LocalDate today = LocalDate.of(2026, 12, 11);

		assertThat(JournalPeriod.ALL.start(today)).isEqualTo(LocalDate.MIN);
		assertThat(JournalPeriod.LAST_THREE_MONTHS.start(today)).isEqualTo(LocalDate.of(2026, 9, 11));
		assertThat(JournalPeriod.LAST_YEAR.start(today)).isEqualTo(LocalDate.of(2025, 12, 11));
	}

	/**
	 * Purpose: Parameterized period strategies reject non-positive durations, so an invalid filter
	 * cannot silently shift the cutoff date into the future.
	 *
	 * <p>Passing 0 or a negative number to LastMonthsPeriodStrategy or LastYearsPeriodStrategy must
	 * throw IllegalArgumentException.
	 */
	@Test
	void rejectsNonPositiveDurations() {
		assertThatThrownBy(() -> new LastMonthsPeriodStrategy(0)).isInstanceOf(IllegalArgumentException.class);
		assertThatThrownBy(() -> new LastMonthsPeriodStrategy(-2)).isInstanceOf(IllegalArgumentException.class);
		assertThatThrownBy(() -> new LastYearsPeriodStrategy(0)).isInstanceOf(IllegalArgumentException.class);
		assertThatThrownBy(() -> new LastYearsPeriodStrategy(-1)).isInstanceOf(IllegalArgumentException.class);
	}

	/**
	 * Purpose: Patient.getCombinedJournal depends only on the PeriodStartStrategy interface, so new
	 * period filters can be supplied without changing Patient.
	 *
	 * <p>Creates an active patient with one approved note dated today. A strategy whose cutoff is
	 * tomorrow must exclude today's note, while a custom 6-month strategy must include it.
	 */
	@Test
	void combinedJournalAcceptsCustomPeriodStrategy() {
		Patient patient = activePatientWithApprovedNote("Ingen smerter.");
		PeriodStartStrategy futureCutoff = today -> today.plusDays(1);

		assertThat(patient.getCombinedJournal(JournalField.SUBJECTIVE, futureCutoff))
				.isEmpty();
		assertThat(patient.getCombinedJournal(JournalField.SUBJECTIVE, new LastMonthsPeriodStrategy(6)))
				.hasSize(1);
	}
}
