package journal.repository;

import java.util.Optional;
import journal.model.finding.FindingRegistration;
import org.springframework.data.jpa.repository.JpaRepository;

public interface FindingRegistrationRepository extends JpaRepository<FindingRegistration, Long> {
	Optional<FindingRegistration> findByCloseUpsFilePath(String path);
}
