/**
 * Journal notes, their corrections, and the periods the combined journal can show.
 *
 * <p>{@link journal.model.journal.JournalNote} is the central class. {@link
 * journal.model.journal.PeriodStartStrategy} and its implementations use the Strategy pattern to decide
 * how far back the combined journal goes.
 */
package journal.model.journal;
