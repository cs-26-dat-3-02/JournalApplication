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

	private Path path(FileReference file) {
		return root.resolve(file.path());
	}

	private static void complete(int status) {
		TransactionSynchronizationUtils.invokeAfterCompletion(
				TransactionSynchronizationManager.getSynchronizations(), status);
	}

	/** Purpose: An uploaded signature is kept when the consent is saved. */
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
	 * Purpose: A withdrawn consent's signature is only deleted once the withdrawal is saved, so a
	 * failed withdrawal does not leave the patient pointing to a deleted file.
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

	/** Purpose: Only images are stored, whatever content type the client claims. */
	@Test
	void contentThatIsNotAnImageIsRejected() {
		byte[] text = "<html></html>".getBytes(StandardCharsets.UTF_8);

		assertThatThrownBy(() -> storage.saveImage("consents", text)).isInstanceOf(IllegalArgumentException.class);
		assertThat(root).isEmptyDirectory();
	}

	/** Purpose: A path from the database cannot read files outside the storage directory. */
	@Test
	void pathOutsideStorageIsRejected() {
		assertThatThrownBy(() -> storage.read(new FileReference("../secret.txt")))
				.isInstanceOf(IllegalArgumentException.class);
	}
}
