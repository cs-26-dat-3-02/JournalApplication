package journal.api.json;

import java.time.LocalDateTime;
import journal.model.journal.Correction;

/** One correction of an approved note: which field, the text it had before, and who changed it. */
public record CorrectionJson(Long id, LocalDateTime timestamp, String field, String previousText, AuthorJson madeBy) {

	public static CorrectionJson of(Correction c) {
		return new CorrectionJson(
				c.getId(), c.getTimestamp(), Names.of(c.getField()), c.getPreviousText(), AuthorJson.of(c.getMadeBy()));
	}
}
