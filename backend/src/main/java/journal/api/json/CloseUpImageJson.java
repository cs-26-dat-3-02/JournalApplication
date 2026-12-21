package journal.api.json;

import java.time.LocalDateTime;
import journal.model.foot.CloseUpImage;

/** A close-up photo. {@code file} is its path under {@code /api/files/}. */
public record CloseUpImageJson(Long id, LocalDateTime timestamp, String file) {

	public static CloseUpImageJson of(CloseUpImage i) {
		return new CloseUpImageJson(i.getId(), i.getTimestamp(), Names.path(i.getFile()));
	}
}
