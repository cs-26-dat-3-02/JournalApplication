package journal.model.organisation;

import java.time.Duration;
import journal.model.Language;

public record Preferences(Language language, UserAccount.TextSize textSize, Duration lockAfter) {}
