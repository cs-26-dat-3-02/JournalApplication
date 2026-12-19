package journal.repository;

import java.util.Optional;
import journal.model.finding.FindingRegistration;
import org.springframework.data.jpa.repository.JpaRepository;

/** The occurrences of findings in journal notes. */
public interface FindingRegistrationRepository extends JpaRepository<FindingRegistration, Long> {
	/** The registration that has a close-up photo, used to decide who may see the file. */
	Optional<FindingRegistration> findByCloseUpsFilePath(String path);
}
