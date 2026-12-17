package journal.function;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardOpenOption;
import java.util.Optional;
import java.util.UUID;
import journal.model.FileReference;
import journal.security.FieldEncryptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

/**
 * Stores files under {@code journal.storage-dir}. A {@link FileReference} is the path below that
 * directory, which {@code FileController} serves on {@code /api/files/{path}}.
 *
 * <p>Changes follow the surrounding transaction: a saved file is deleted again if it rolls back, and
 * a deleted file is only removed once it commits. So the database never points to a missing file,
 * and no file is left without a reference.
 */
@Service
public class FileStorage {

	private final Path root;
	private final FieldEncryptor encryptor;

	/** Convenience constructor without encryption, used by standalone unit tests. */
	public FileStorage(Path root) {
		this(root, FieldEncryptor.disabled());
	}

	/**
	 * Creates the file storage backed by {@code root}, optionally encrypting stored files through
	 * {@code encryptor}.
	 */
	@Autowired
	public FileStorage(@Value("${journal.storage-dir}") Path root, FieldEncryptor encryptor) {
		this.root = root.toAbsolutePath().normalize();
		this.encryptor = encryptor;
	}

	/**
	 * Saves a PNG or JPEG image in {@code folder} under a new random name.
	 *
	 * <p>The name is random so an upload never overwrites another file. If the surrounding
	 * transaction rolls back, the file is deleted again.
	 *
	 * @param folder the folder below the storage directory, e.g. {@code consents}
	 * @param content the image's bytes; the type is decided from them, not from the client
	 * @return the reference to store in the database
	 * @throws IllegalArgumentException if the content is not a PNG or JPEG image
	 */
	public FileReference saveImage(String folder, byte[] content) {
		// Validate the real PNG/JPEG magic bytes before encrypting the payload for disk storage.
		FileReference file = new FileReference(folder + "/" + UUID.randomUUID() + "." + imageExtension(content));
		Path path = resolve(file);
		try {
			Files.createDirectories(path.getParent());
			Files.write(path, encryptor.encryptBytes(content), StandardOpenOption.CREATE_NEW);
		} catch (IOException e) {
			throw new UncheckedIOException(e);
		}
		if (TransactionSynchronizationManager.isSynchronizationActive()) {
			TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
				@Override
				public void afterCompletion(int status) {
					if (status != STATUS_COMMITTED) {
						deleteNow(path);
					}
				}
			});
		}
		return file;
	}

	/**
	 * Reads a stored file (decrypting it transparently if it was saved with encryption enabled),
	 * e.g. to serve it via {@code FileController} or embed it in an export.
	 *
	 * @param file the file to read
	 * @return the decrypted content, or empty if the file does not exist
	 * @throws IllegalArgumentException if the path points outside the storage directory
	 */
	public Optional<byte[]> read(FileReference file) {
		Path path = resolve(file);
		if (!Files.isRegularFile(path)) {
			return Optional.empty();
		}
		try {
			return Optional.of(encryptor.decryptBytes(Files.readAllBytes(path)));
		} catch (IOException e) {
			throw new UncheckedIOException(e);
		}
	}

	/**
	 * Deletes a stored file once the surrounding transaction commits.
	 *
	 * <p>Waiting for the commit means a rollback still has the file. Without a transaction the file
	 * is deleted at once. A missing file is ignored.
	 *
	 * @param file the file to delete
	 * @throws IllegalArgumentException if the path points outside the storage directory
	 */
	public void delete(FileReference file) {
		Path path = resolve(file);
		if (TransactionSynchronizationManager.isSynchronizationActive()) {
			TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
				@Override
				public void afterCommit() {
					deleteNow(path);
				}
			});
		} else {
			deleteNow(path);
		}
	}

	private Path resolve(FileReference file) {
		Path path = root.resolve(file.path()).normalize();
		if (!path.startsWith(root) || path.equals(root)) {
			throw new IllegalArgumentException("Invalid file path: " + file.path());
		}
		return path;
	}

	private static void deleteNow(Path path) {
		try {
			Files.deleteIfExists(path);
		} catch (IOException e) {
			throw new UncheckedIOException(e);
		}
	}

	/** Decided from the first bytes, since the content type the client sends can be anything. */
	private static String imageExtension(byte[] content) {
		// PNG file signature starts with 0x89 followed by ASCII "PNG".
		if (startsWith(content, 0x89, 'P', 'N', 'G')) {
			return "png";
		}
		// JPEG files start with the SOI marker (0xFF 0xD8) followed by a segment marker (0xFF).
		if (startsWith(content, 0xFF, 0xD8, 0xFF)) {
			return "jpg";
		}
		throw new IllegalArgumentException("Only PNG and JPEG images can be uploaded");
	}

	private static boolean startsWith(byte[] content, int... prefix) {
		if (content.length < prefix.length) {
			return false;
		}
		for (int i = 0; i < prefix.length; i++) {
			// Mask with 0xFF to convert signed Java bytes (-128..127) to unsigned values (0..255).
			if ((content[i] & 0xFF) != prefix[i]) {
				return false;
			}
		}
		return true;
	}
}
