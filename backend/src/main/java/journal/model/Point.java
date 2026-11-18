package journal.model;

import jakarta.persistence.Embeddable;

/**
 * A position on an overview image as fractions (0–1) of its width and height, so it fits the
 * image at any size.
 */
@Embeddable
public record Point(double x, double y) {}
