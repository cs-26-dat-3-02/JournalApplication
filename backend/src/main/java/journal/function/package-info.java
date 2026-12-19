/**
 * The use cases of the system. Each service covers one area, e.g. {@link
 * journal.function.JournalAdministration} for journal notes and {@link
 * journal.function.FindingAdministration} for findings.
 *
 * <p>The services are thin on purpose. Rules about a single object, such as "an approved note is
 * locked", are in {@link journal.model}. The services coordinate what one entity cannot do alone:
 * saving, deleting files and changing several entities together.
 *
 * <p>Writing methods are {@code @Transactional}: either every change is saved, or none of them are if
 * an exception is thrown. Many of them never call {@code save}. An entity loaded in a transaction is
 * tracked by Hibernate, which compares it with its original values and writes the differences when the
 * transaction commits (dirty checking). {@code save} is only needed for new objects.
 */
package journal.function;
