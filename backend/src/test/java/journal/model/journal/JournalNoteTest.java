package journal.model.journal;

import static org.junit.jupiter.api.Assertions.assertEquals;

import org.junit.jupiter.api.Test;

class JournalNoteTest {

	// ---------------------------------------------------------------------------
	// Tests
	// ---------------------------------------------------------------------------

	/**
	 * Purpose: Collecting a finding twice does not duplicate a description that spans multiple lines.
	 *
	 * <p>The existing text uses Windows line endings while the generated description uses Unix line
	 * endings. The existing text is kept as-is, including the practitioner's surrounding notes.
	 */
	@Test
	void skipsAnExistingMultilineBlock() {
		String existing = "Before\r\n• Finding: Redness\r\nImproved since last visit\r\nAfter";

		assertEquals(existing, JournalNote.appendLine(existing, "• Finding: Redness\nImproved since last visit"));
	}

	/**
	 * Purpose: A shorter finding description is still added when it only matches part of a line.
	 *
	 * <p>The note already mentions persistent redness. A generated line about redness alone is still
	 * appended because it is a separate observation.
	 */
	@Test
	void appendsBlockThatOnlyMatchesPartOfLine() {
		String existing = "• Finding: Redness persists";

		assertEquals(existing + "\n• Finding: Redness", JournalNote.appendLine(existing, "• Finding: Redness"));
	}
}
