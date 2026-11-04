package journal.api;

import java.nio.file.Files;
import java.nio.file.Path;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.MediaTypeFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

/** Serves stored files, e.g. photos, by the path in their {@code FileReference}. */
@RestController
public class FileController {

	private final Path root;

	public FileController(@Value("${journal.storage-dir}") Path root) {
		this.root = root.toAbsolutePath().normalize();
	}

	@GetMapping("/api/files/{*path}")
	public ResponseEntity<Resource> file(@PathVariable String path) {
		Path file = root.resolve(path.substring(1)).normalize();
		if (!file.startsWith(root) || !Files.isRegularFile(file)) {
			throw new ResponseStatusException(HttpStatus.NOT_FOUND, "File not found");
		}
		Resource resource = new FileSystemResource(file);
		MediaType type = MediaTypeFactory.getMediaType(resource).orElse(MediaType.APPLICATION_OCTET_STREAM);
		return ResponseEntity.ok().contentType(type).body(resource);
	}
}
