package journal.repository;

import journal.model.finding.FindingRegistration;
import org.springframework.data.jpa.repository.JpaRepository;

public interface FindingRegistrationRepository extends JpaRepository<FindingRegistration, Long> {}
