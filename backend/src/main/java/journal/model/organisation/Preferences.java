package journal.model.organisation;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import journal.model.Language;

public record Preferences(
        @NotNull Language language,
        @NotNull UserAccount.TextSize textSize,
        @NotNull @Min(1) @Max(120) Integer lockAfterMinutes) {
}
