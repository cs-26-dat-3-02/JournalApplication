package journal.function;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import journal.TestImages;
import journal.model.FileReference;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.transaction.support.TransactionSynchronizationUtils;

/**
 * Tests that stored files follow the transaction, by running the callbacks Spring runs when a
 * transaction commits or rolls back.
 */
class FileStorageTest {

	@TempDir
	private Path root;

	private FileStorage storage;

	@BeforeEach
	void setUp() {
		storage = new FileStorage(root);
	}

	@AfterEach
	void tearDown() {
		if (TransactionSynchronizationManager.isSynchronizationActive()) {
			TransactionSynchronizationManager.clearSynchronization();
		}
	}

	// ---------------------------------------------------------------------------
	// Helpers
	// ---------------------------------------------------------------------------

	/** The file's place on disk, to check it directly and not through {@link FileStorage}. */
	private Path path(FileReference file) {
		return root.resolve(file.path());
	}

	/** Ends the simulated transaction with {@code status}, as Spring does after a commit or rollback. */
	private static void complete(int status) {
		TransactionSynchronizationUtils.invokeAfterCompletion(
				TransactionSynchronizationManager.getSynchronizations(), status);
	}

	// ---------------------------------------------------------------------------
	// Tests
	// ---------------------------------------------------------------------------

	/**
	 * Purpose: An uploaded signature is kept when the consent is saved, since it is the patient's
	 * documentation of the consent.
	 *
	 * <p>Saves a PNG in {@code consents} and commits. The file must have a random name with the
	 * {@code .png} extension and the same bytes, both on disk and through {@link FileStorage#read}.
	 */
	@Test
	void savedImageIsKeptWhenTransactionCommits() throws Exception {
		TransactionSynchronizationManager.initSynchronization();
		byte[] png = TestImages.png();

		FileReference file = storage.saveImage("consents", png);
		complete(TransactionSynchronization.STATUS_COMMITTED);

		assertThat(file.path()).startsWith("consents/").endsWith(".png");
		assertThat(Files.readAllBytes(path(file))).isEqualTo(png);
		assertThat(storage.read(file))
				.hasValueSatisfying(content -> assertThat(content).isEqualTo(png));
	}

	/**
	 * Purpose: If saving the consent fails after the signature is written, the file is removed, so no
	 * signature is left that no patient points to.
	 *
	 * <p>Saves a PNG and rolls back. The file exists until the rollback and is gone after it.
	 */
	@Test
	void savedImageIsDeletedWhenTransactionRollsBack() {
		TransactionSynchronizationManager.initSynchronization();

		FileReference file = storage.saveImage("consents", TestImages.png());
		assertThat(path(file)).exists();
		complete(TransactionSynchronization.STATUS_ROLLED_BACK);

		assertThat(path(file)).doesNotExist();
	}

	/**
	 * Purpose: A file is only deleted once the change that removes it is saved, so a failed
	 * withdrawal does not leave the patient pointing to a deleted file.
	 *
	 * <p>Saves a PNG outside a transaction, then deletes it inside one. The file must still exist
	 * after {@link FileStorage#delete} and be gone after the commit.
	 */
	@Test
	void deleteWaitsForCommit() {
		FileReference file = storage.saveImage("consents", TestImages.png());
		TransactionSynchronizationManager.initSynchronization();

		storage.delete(file);
		assertThat(path(file)).exists();
		TransactionSynchronizationUtils.triggerAfterCommit();

		assertThat(path(file)).doesNotExist();
	}

	/**
	 * Purpose: Only images are stored, whatever content type the client claims, so the storage cannot
	 * be used to serve e.g. HTML from the app's address.
	 *
	 * <p>Saves HTML as a signature. Expects an {@link IllegalArgumentException} from {@link
	 * FileStorage#saveImage}, and nothing written to disk.
	 */
	@Test
	void contentThatIsNotAnImageIsRejected() {
		byte[] text = "<html></html>".getBytes(StandardCharsets.UTF_8);

		assertThatThrownBy(() -> storage.saveImage("consents", text)).isInstanceOf(IllegalArgumentException.class);
		assertThat(root).isEmptyDirectory();
	}

	/**
	 * Purpose: A path from the database cannot read files outside the storage directory, so a wrong
	 * or tampered reference cannot expose other files on the server.
	 *
	 * <p>Reads {@code ../secret.txt}. Expects an {@link IllegalArgumentException} from {@link
	 * FileStorage#read}.
	 */
	@Test
	void pathOutsideStorageIsRejected() {
		assertThatThrownBy(() -> storage.read(new FileReference("../secret.txt")))
				.isInstanceOf(IllegalArgumentException.class);
	}
}
