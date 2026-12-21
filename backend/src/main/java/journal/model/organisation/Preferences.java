package journal.model.organisation;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import journal.model.Language;

/** The user's choices for the app. The screen locks after 1 to 120 minutes without activity. */
public record Preferences(
        @NotNull Language language,
        @NotNull UserAccount.TextSize textSize,
        @NotNull @Min(1) @Max(120) Integer lockAfterMinutes) {
}
