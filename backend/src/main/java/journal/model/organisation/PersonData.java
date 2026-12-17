package journal.model.organisation;

import java.time.LocalDate;

import jakarta.validation.constraints.NotBlank;

public record PersonData(
		@NotBlank String firstName, @NotBlank String lastName, String phone, @NotBlank String email, String address, LocalDate dateOfBirth) {}
