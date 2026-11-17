package journal.model.foot;

import java.time.LocalDateTime;

public abstract class Image {

	private final LocalDateTime timestamp = LocalDateTime.now();

	public LocalDatatTime getTimestamp() {
		return timestamp;
	}
}
