package journal.model.journal;

import static org.junit.jupiter.api.Assertions.assertEquals;

import org.junit.jupiter.api.Test;

class JournalNoteTest {

	// ---------------------------------------------------------------------------
	// Tests
	// ---------------------------------------------------------------------------

	/**
	 * Purpose: Collecting a finding twice preserves a single copy of its description even when it
	 * contains several lines.
	 *
	 * <p>The existing text has Windows line endings and the generated description has Unix line
	 * endings. The existing text is returned verbatim, including the practitioner's surrounding
	 * notes.
	 */
	@Test
	void skipsAnExistingMultilineBlock() {
		String existing = "Before\r\n• Finding: Redness\r\nImproved since last visit\r\nAfter";

		assertEquals(existing, JournalNote.appendLine(existing, "• Finding: Redness\nImproved since last visit"));
	}

	/**
	 * Purpose: A shorter finding description is still added if it only matches part of a line.
	 *
	 * <p>The record already mentions persistent redness. A generated line about redness alone is
	 * appended because it is a separate observation.
	 */
	@Test
	void appendsABlockThatOnlyMatchesPartOfALine() {
		String existing = "• Finding: Redness persists";

		assertEquals(existing + "\n• Finding: Redness", JournalNote.appendLine(existing, "• Finding: Redness"));
	}
}
