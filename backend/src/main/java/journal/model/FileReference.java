package journal.model;

import jakarta.persistence.Embeddable;

/**
 * Where a stored file is, as a path below the storage directory, e.g. {@code consents/1234.png}.
 *
 * <p>The database only holds this path, and the file is on disk. {@code @Embeddable} means it has no table
 * of its own but is stored as a column in the table of the entity that uses it.
 */
@Embeddable
public record FileReference(String path) {}
