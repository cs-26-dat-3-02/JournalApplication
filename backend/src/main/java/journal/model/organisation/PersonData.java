package journal.model.organisation;

import java.time.LocalDate;

import jakarta.validation.constraints.NotBlank;

/** Name and contact details as submitted, for both patients and users. */
public record PersonData(
		@NotBlank String firstName, @NotBlank String lastName, String phone, @NotBlank String email, String address, LocalDate dateOfBirth) {}
