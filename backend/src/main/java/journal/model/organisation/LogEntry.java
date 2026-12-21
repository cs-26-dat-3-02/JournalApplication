package journal.model.organisation;

import java.time.LocalDateTime;

/** An event in a patient's log. Planned, not stored yet. */
public class LogEntry {

	public enum Action {
		CREATED,
		UPDATED,
		CONSENT_GIVEN,
		EXPORTED
	}

	private LocalDateTime timestamp;
	private Action action;
	private String description;
	private UserAccount madeBy;
}
