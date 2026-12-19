package journal.model.organisation;

import jakarta.validation.constraints.NotBlank;

/** What the login screen sends. {@code @NotBlank} makes Spring answer 400 if a field is empty. */
public record LoginRequest(@NotBlank String email, @NotBlank String password) {}
