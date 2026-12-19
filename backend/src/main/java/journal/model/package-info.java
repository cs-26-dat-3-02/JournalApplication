/**
 * The domain model: the classes the system is about, and the rules that apply to them.
 *
 * <pre>
 * Clinic
 *   Patient
 *     HealthEntry
 *     Foot
 *       Finding                  a condition, followed over time
 *     JournalNote                one consultation
 *       OverviewImage            a foot seen from above or below
 *       Correction               the text before a correction
 *       FindingRegistration      one finding, as seen at this consultation
 *         CloseUpImage
 * </pre>
 *
 * <p>The entities protect their own rules. They have methods such as {@link
 * journal.model.journal.JournalNote#approve} instead of a setter for the state, so an invalid change
 * is rejected no matter which part of the system makes it. They signal it with {@code
 * IllegalStateException} when the object's state does not allow the change and {@code
 * IllegalArgumentException} when the input is wrong.
 *
 * <p>Lists are returned as copies, so they can only be changed through these methods. The {@code
 * protected} constructors without parameters are for Hibernate, which needs one to create an object
 * from a row.
 */
package journal.model;
