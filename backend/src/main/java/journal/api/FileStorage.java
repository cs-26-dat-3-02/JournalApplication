package journal.api;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Locale;
import journal.model.FileReference;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.multipart.MultipartFile;

/** Stores uploaded files under {@code journal.storage-dir} and returns their {@link FileReference}. */
@Component
public class FileStorage {

	private final Path root;

	public FileStorage(@Value("${journal.storage-dir}") Path root) {
		this.root = root.toAbsolutePath().normalize();
	}

	/**
	 * Saves a patient's consent signature image under {@code consents/{patientId}{ext}}.
	 *
	 * @param patientId the patient giving consent
	 * @param file the uploaded signature image ({@code image/png}, {@code image/jpeg} or {@code image/svg+xml})
	 * @return the relative {@link FileReference} stored in the database
	 */
	public FileReference storeConsentSignature(long patientId, MultipartFile file) throws IOException {
		if (file == null || file.isEmpty()) {
			throw new IllegalArgumentException("Signature file is required");
		}
		String extension = extensionFor(file.getContentType());
		String relativePath = "consents/" + patientId + extension;
		Path target = root.resolve(relativePath).normalize();
		if (!target.startsWith(root)) {
			throw new IllegalArgumentException("Invalid file path");
		}
		Files.createDirectories(target.getParent());
		Files.write(target, file.getBytes());
		return new FileReference(relativePath);
	}

	private static String extensionFor(String contentType) {
		if (contentType == null) {
			throw new IllegalArgumentException("Signature content type is required");
		}
		String baseType = contentType.split(";")[0].trim().toLowerCase(Locale.ROOT);
		return switch (baseType) {
			case "image/png" -> ".png";
			case "image/jpeg" -> ".jpg";
			case "image/svg+xml" -> ".svg";
			default -> throw new IllegalArgumentException("Unsupported signature format: " + baseType);
		};
	}
}
