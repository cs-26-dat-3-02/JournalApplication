package journal.repository;

import java.util.List;
import java.util.Optional;
import journal.model.organisation.Clinic;
import org.springframework.data.jpa.repository.JpaRepository;

/** Clinics, see {@link journal.repository} for how the methods work. */
public interface ClinicRepository extends JpaRepository<Clinic, Long> {

	List<Clinic> findByState(Clinic.State state);

	List<Clinic> findByNameContainingIgnoreCase(String query);

	/** The clinic that owns a logo file, used to decide who may see it. */
	Optional<Clinic> findByLogoPath(String path);
}
