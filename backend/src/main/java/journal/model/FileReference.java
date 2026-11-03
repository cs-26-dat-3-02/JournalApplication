package journal.model;

import jakarta.persistence.Embeddable;

@Embeddable
public record FileReference(String path) {}
