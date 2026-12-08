package journal.repository;

import java.util.Optional;
import journal.model.organisation.UserAccount;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UserRepository extends JpaRepository<UserAccount, Long> {
	Optional<UserAccount> findByEmail(String email);

	Optional<UserAccount> findFirstByClinicIdAndRoleOrderByIdAsc(
			Long clinicId, UserAccount.Role role); // The clinic's first admin.

	long countByClinicIdAndState(Long clinicId, UserAccount.State state); // The number of active users in a clinic.

	boolean existsByEmailIgnoreCase(String email); // Checks if email is taken when creating a new clinic.
}
