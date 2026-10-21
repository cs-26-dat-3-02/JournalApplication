package journal.model.organisation;

import java.time.LocalDate;

public record PersonData(
		String firstName, String lastName, String phone, String email, String address, LocalDate dateOfBirth) {}
