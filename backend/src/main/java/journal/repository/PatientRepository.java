package journal.repository;

import journal.model.organisation.Patient;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface PatientRepository extends JpaRepository<Patient, Long> {

	/**
	 * Deletes the patient in one statement and leaves the rest to the database's ON DELETE CASCADE.
	 * Deleting through Hibernate would remove the feet before the finding registrations that point
	 * to them, which the foreign keys do not allow.
	 */
	@Modifying(flushAutomatically = true, clearAutomatically = true)
	@Query(value = "DELETE FROM patient WHERE id = :id", nativeQuery = true)
	void deletePermanently(@Param("id") long id);
}
