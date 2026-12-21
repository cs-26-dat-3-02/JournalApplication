package journal.repository;

import journal.model.organisation.FootCarePractitioner;
import org.springframework.data.jpa.repository.JpaRepository;

/** Practitioners, i.e. the rows in {@code users} that are not system administrators. */
public interface FootCarePractitionerRepository extends JpaRepository<FootCarePractitioner, Long> {}
