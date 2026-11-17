package journal.model.foot;

import java.time.LocalDateTime;

public abstract class Image {

	private final LocalDateTime timestamp = LocalDateTime.now();

	public LocalDateTime getTimestamp() {
		return timestamp;
	}
}
