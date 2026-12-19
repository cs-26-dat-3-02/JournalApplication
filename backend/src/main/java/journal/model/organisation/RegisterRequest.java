package journal.model.organisation;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;

/**
 * What a clinic administrator sends to create a user.
 *
 * <p>The annotations only check that fields are present. The contents are checked by {@link
 * util.Sanitize#sanitizeRegistration}.
 */
public record RegisterRequest(
		@NotNull UserAccount.Role role,
		@NotBlank String email,
		@NotBlank String password,
		@NotBlank String firstName,
		@NotBlank String lastName,
		String address,
		String phone,
		LocalDate dateOfBirth,
		@NotNull @Min(1) @Max(120) Integer lockAfterMinutes) {
}
