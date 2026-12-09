package journal.repository;

import java.util.List;
import java.util.Optional;
import journal.model.organisation.Clinic;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ClinicRepository extends JpaRepository<Clinic, Long> {

	List<Clinic> findByState(Clinic.State state);
	
	List<Clinic> findByNameContainingIgnoreCase(String query);

	Optional<Clinic> findByLogoPath(String path);
}
