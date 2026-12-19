package journal.repository;

import journal.model.finding.Finding;
import org.springframework.data.jpa.repository.JpaRepository;

/** Findings. The methods from {@code JpaRepository} are enough. */
public interface FindingRepository extends JpaRepository<Finding, Long> {}
