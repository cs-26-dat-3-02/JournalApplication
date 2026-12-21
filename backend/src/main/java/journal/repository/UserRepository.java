package journal.repository;

import java.util.Optional;
import journal.model.organisation.UserAccount;
import org.springframework.data.jpa.repository.JpaRepository;

/** User accounts. Emails are compared without regard to case, as the unique index in the database does. */
public interface UserRepository extends JpaRepository<UserAccount, Long> {
	/** Finds a user by the exact email. Use {@link #findByEmailIgnoreCase} for what a user typed. */
	Optional<UserAccount> findByEmail(String email);

	/** Finds a user by email, so {@code Anna@klinik.dk} and {@code anna@klinik.dk} are the same account. */
	Optional<UserAccount> findByEmailIgnoreCase(String email);

	/** The clinic's first user with a role, e.g. the administrator it was created with. */
	Optional<UserAccount> findFirstByClinicIdAndRoleOrderByIdAsc(Long clinicId, UserAccount.Role role);

	/** How many users a clinic has in a state. */
	long countByClinicIdAndState(Long clinicId, UserAccount.State state);

	/** Whether the email is taken. */
	boolean existsByEmailIgnoreCase(String email);
}
