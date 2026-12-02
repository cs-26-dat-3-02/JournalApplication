package journal.model.organisation;

import java.time.LocalDate;

public record RegisterRequest(
                UserAccount.Role role,
                String email,
                String password,
                String firstName,
                String lastName,
                String address,
                String phone,
                LocalDate dateOfBirth,
                int lockAfterMinutes) {
}
