package journal.security;

import static org.assertj.core.api.Assertions.assertThat;

import jakarta.persistence.EntityManager;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import journal.TestcontainersConfiguration;
import journal.function.FileStorage;
import journal.function.PatientAdministration;
import journal.model.FileReference;
import journal.model.JournalField;
import journal.model.Language;
import journal.model.journal.JournalNote;
import journal.model.organisation.Clinic;
import journal.model.organisation.FootCarePractitioner;
import journal.model.organisation.HealthEntry;
import journal.model.organisation.HealthEntryData;
import journal.model.organisation.Patient;
import journal.repository.ClinicRepository;
import journal.repository.FootCarePractitionerRepository;
import journal.repository.JournalNoteRepository;
import journal.repository.PatientRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;

/**
 * Verifies end-to-end application-level encryption against PostgreSQL and {@link FileStorage}:
 * sensitive patient fields and uploaded images are written as AES-256-GCM ciphertext in the
 * database and on disk, while JPA repositories and {@link FileStorage} transparently return
 * plaintext to the application.
 */
@SpringBootTest(
		properties = {
			"journal.security.encryption.enabled=true",
			"journal.security.encryption.key=MDEyMzQ1Njc4OWFiY2RlZjAxMjM0NTY3ODlhYmNkZWY=",
		})
@ActiveProfiles("dev")
@Import(TestcontainersConfiguration.class)
@Transactional
class ApplicationEncryptionIntegrationTest {

	@Autowired
	private PatientAdministration patientAdministration;

	@Autowired
	private ClinicRepository clinicRepository;

	@Autowired
	private PatientRepository patientRepository;

	@Autowired
	private FootCarePractitionerRepository practitionerRepository;

	@Autowired
	private JournalNoteRepository journalNoteRepository;

	@Autowired
	private FileStorage fileStorage;

	@Autowired
	private EntityManager entityManager;

	@Autowired
	private JdbcTemplate jdbcTemplate;

	@Value("${journal.storage-dir}")
	private Path storageDir;

	// ---------------------------------------------------------------------------
	// Helpers
	// ---------------------------------------------------------------------------

	private static final byte[] MINIMAL_PNG = {
		(byte) 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A, 0, 0, 0, 13, 'I', 'H', 'D', 'R'
	};

	// ---------------------------------------------------------------------------
	// Tests
	// ---------------------------------------------------------------------------

	/**
	 * Purpose: Sensitive patient details, health entries, journal texts, and signature files must be
	 * stored encrypted in PostgreSQL and on disk when encryption is enabled, while remaining
	 * transparent to the Java domain layer.
	 *
	 * <p>Creates a patient with a health entry, consent signature, and journal note, flushes and
	 * clears the persistence context, then checks both raw SQL rows (via {@link JdbcTemplate}) and
	 * the raw file on disk to confirm no plaintext is stored, before verifying JPA and
	 * {@link FileStorage} decrypt everything cleanly.
	 */
	@Test
	void patientHealthDataJournalNotesAndImagesAreStoredEncrypted() throws Exception {
		Clinic clinic = clinicRepository.findById(1L).orElseThrow();
		FootCarePractitioner author = practitionerRepository.findById(1L).orElseThrow();

		Patient patient =
				patientAdministration.createPatient(clinic, "Freja", "Madsen", "20112233", "Smerter under forfoden");
		patient.updateHealthData(List.of(new HealthEntryData(
				null, HealthEntry.Category.DIAGNOSIS, "Diabetes type 1", "Insulinbehandlet", true)));
		patientAdministration.registerConsent(patient, MINIMAL_PNG, Language.DA, "Samtykkeerklæring", null);

		JournalNote note = new JournalNote(patient, author);
		note.editDraftText(JournalField.SUBJECTIVE, "Ømhed ved højre hæl");
		note.editDraftText(JournalField.OBJECTIVE, "Fissur på 1 cm");
		note.editDraftText(JournalField.TREATMENT_PLAN, "Beskæring og fed creme");
		journalNoteRepository.save(note);

		entityManager.flush();
		entityManager.clear();

		// Raw PostgreSQL columns must hold versioned ciphertext, never plaintext.
		String rawFirstName = jdbcTemplate.queryForObject(
				"SELECT first_name FROM patient WHERE id = ?", String.class, patient.getId());
		String rawDiagnosis = jdbcTemplate.queryForObject(
				"SELECT name FROM health_entry WHERE patient_id = ?", String.class, patient.getId());
		String rawSubjective = jdbcTemplate.queryForObject(
				"SELECT subjective FROM journal_note WHERE id = ?", String.class, note.getId());

		assertThat(rawFirstName).startsWith(FieldEncryptor.TEXT_PREFIX).doesNotContain("Freja");
		assertThat(rawDiagnosis).startsWith(FieldEncryptor.TEXT_PREFIX).doesNotContain("Diabetes");
		assertThat(rawSubjective).startsWith(FieldEncryptor.TEXT_PREFIX).doesNotContain("højre hæl");

		// Raw signature file on disk must start with the encryption header, not PNG magic bytes.
		FileReference signatureRef = patient.getConsentSignature();
		byte[] rawFileOnDisk = Files.readAllBytes(storageDir.toAbsolutePath().resolve(signatureRef.path()));
		assertThat(rawFileOnDisk).startsWith(FieldEncryptor.FILE_MAGIC);

		// Reading through JPA and FileStorage must transparently decrypt back to the original values.
		Patient reloadedPatient = patientRepository.findById(patient.getId()).orElseThrow();
		JournalNote reloadedNote = journalNoteRepository.findById(note.getId()).orElseThrow();

		assertThat(reloadedPatient.getFirstName()).isEqualTo("Freja");
		assertThat(reloadedPatient.getShortDescription()).isEqualTo("Smerter under forfoden");
		assertThat(reloadedPatient.getHealthEntries())
				.singleElement()
				.extracting(HealthEntry::getName, HealthEntry::getDescription)
				.containsExactly("Diabetes type 1", "Insulinbehandlet");
		assertThat(reloadedNote.getText(JournalField.SUBJECTIVE)).isEqualTo("Ømhed ved højre hæl");
		assertThat(reloadedNote.getText(JournalField.OBJECTIVE)).isEqualTo("Fissur på 1 cm");
		assertThat(reloadedNote.getText(JournalField.TREATMENT_PLAN)).isEqualTo("Beskæring og fed creme");
		assertThat(fileStorage.read(signatureRef)).contains(MINIMAL_PNG);
	}

	/**
	 * Purpose: Enabling encryption on a database that already contains unencrypted rows (such as the
	 * dev seed) must still allow reading those legacy rows without error.
	 *
	 * <p>Loads seeded patient 1 from {@code R__dev_seed.sql} while encryption is enabled and checks
	 * that its unencrypted fields are returned normally.
	 */
	@Test
	void legacyPlaintextDevSeedRemainsReadableWhenEncryptionIsEnabled() {
		Patient seeded = patientRepository.findById(1L).orElseThrow();

		assertThat(seeded.getFirstName()).isEqualTo("Test");
		assertThat(seeded.getLastName()).isEqualTo("Testesen");
	}
}
