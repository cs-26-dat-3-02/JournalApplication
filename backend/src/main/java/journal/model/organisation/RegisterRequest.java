package journal.model.organisation;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;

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
