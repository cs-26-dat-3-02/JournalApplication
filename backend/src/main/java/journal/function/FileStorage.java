package journal.function;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.UUID;
import journal.model.FileReference;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

@Service
public class FileStorage {
    private final Path root;

    public FileStorage(@Value("${journal.storage-dir}") Path root) {
        this.root = root.toAbsolutePath().normalize();
    } 
    public FileReference saveOverviewImage(MultipartFile file)
        throws IOException {
            if (file == null || file.isEmpty()) {
                throw new IllegalArgumentException("Image file is required");
            }
            String extension = switch (
                file.getContentType() == null ? "" : file.getContentType()
            ) {
                case "image/jpeg" -> ".jpg";
                case "image/png" -> ".png";
                default -> throw new IllegalArgumentException(
                    "Unsupported image type"
                );
            };
            if  (file.getSize() > 10 * 1024 * 1024) {
                throw new IllegalArgumentException("Image file is too large");
            }

            String filename = UUID.randomUUID() + extension;
            Path directory = root.resolve("overview-images");
            Files.createDirectories(directory);
            Path destination = directory.resolve(filename);

            try (var input = file.getInputStream()) {
                Files.copy(input, destination);
            }
            return new FileReference("overview-images/" + filename);
        }
    }
