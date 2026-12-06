package journal.function;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardOpenOption;
import java.util.Optional;
import java.util.UUID;
import journal.model.FileReference;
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

	public FileStorage(@Value("${journal.storage-dir}") Path root) {
		this.root = root.toAbsolutePath().normalize();
	}

	/**
	 * Saves a PNG or JPEG image in {@code folder} under a new random name.
	 *
	 * @throws IllegalArgumentException if the content is not a PNG or JPEG image
	 */
	public FileReference saveImage(String folder, byte[] content) {
		FileReference file = new FileReference(folder + "/" + UUID.randomUUID() + "." + imageExtension(content));
		Path path = resolve(file);
		try {
			Files.createDirectories(path.getParent());
			Files.write(path, content, StandardOpenOption.CREATE_NEW);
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

	/** The content of {@code file}, or empty if it does not exist. */
	public Optional<byte[]> read(FileReference file) {
		Path path = resolve(file);
		if (!Files.isRegularFile(path)) {
			return Optional.empty();
		}
		try {
			return Optional.of(Files.readAllBytes(path));
		} catch (IOException e) {
			throw new UncheckedIOException(e);
		}
	}

	/** Deletes {@code file} once the surrounding transaction commits. A missing file is ignored. */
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
		if (startsWith(content, 0x89, 'P', 'N', 'G')) {
			return "png";
		}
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
			if ((content[i] & 0xFF) != prefix[i]) {
				return false;
			}
		}
		return true;
	}
}
