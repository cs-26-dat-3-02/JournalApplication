package journal.repository;

import java.util.Optional;
import journal.model.organisation.UserAccount;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UserRepository extends JpaRepository<UserAccount, Long> {
	Optional<UserAccount> findByEmail(String email);

	Optional<UserAccount> findFirstByClinicIdAndRoleOrderByIdAsc(
			Long clinicId, UserAccount.Role role); // The number of active users in a clinic.

	long countByClinicIdAndState(Long clinicId, UserAccount.State state); // The clinics first admin.

	boolean existsByEmail(String email); // Checks if email is taken when creating a new clinic.
}
