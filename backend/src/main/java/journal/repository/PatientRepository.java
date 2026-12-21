package journal.repository;

import jakarta.persistence.LockModeType;
import java.util.List;
import java.util.Optional;
import journal.model.organisation.Patient;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

/** Patients, with two queries that cannot be expressed as a method name. */
public interface PatientRepository extends JpaRepository<Patient, Long> {

	/** The clinic's patients, newest first. */
	List<Patient> findByClinicIdOrderByIdDesc(long clinicId);

	/** The patient a foot belongs to, since {@code Foot} has no reference back to its patient. */
	Optional<Patient> findByFeetId(long footId);

	/** The patient who signed, used to decide who may see the signature file. */
	Optional<Patient> findByConsentSignaturePath(String path);

	/** Locks the patient before checking for an existing draft in the same transaction. */
	@Lock(LockModeType.PESSIMISTIC_WRITE)
	@Query("SELECT patient FROM Patient patient WHERE patient.id = :id")
	Optional<Patient> findForJournalNoteCreation(@Param("id") long id);

	/**
	 * Deletes the patient and everything that belongs to it, e.g. when consent is withdrawn.
	 *
	 * <p>Deletes in one statement and leaves the rest to the database's ON DELETE CASCADE. Deleting
	 * through Hibernate would remove the feet before the finding registrations that point to them,
	 * which the foreign keys do not allow. The persistence context is cleared afterwards, so loaded
	 * entities of the patient are detached. Stored files are not deleted.
	 *
	 * @param id the patient's id
	 */
	@Modifying(flushAutomatically = true, clearAutomatically = true)
	@Query(value = "DELETE FROM patient WHERE id = :id", nativeQuery = true)
	void deletePermanently(@Param("id") long id);
}
