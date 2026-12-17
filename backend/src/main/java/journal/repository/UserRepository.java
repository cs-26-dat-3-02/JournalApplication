package journal.repository;

import java.util.Optional;
import journal.model.organisation.UserAccount;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UserRepository extends JpaRepository<UserAccount, Long> {
	Optional<UserAccount> findByEmail(String email);

	Optional<UserAccount> findByEmailIgnoreCase(String email);

	Optional<UserAccount> findFirstByClinicIdAndRoleOrderByIdAsc(Long clinicId, UserAccount.Role role);

	long countByClinicIdAndState(Long clinicId, UserAccount.State state);

	boolean existsByEmailIgnoreCase(String email);
}
