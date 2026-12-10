package journal.model.foot;

import jakarta.persistence.AttributeOverride;
import jakarta.persistence.Column;
import jakarta.persistence.Embedded;
import jakarta.persistence.Entity;
import java.time.LocalDateTime;
import journal.model.FileReference;

/** A close-up photo of a finding, taken at one registration. */
@Entity
public class CloseUpImage extends Image {

	@Embedded
	@AttributeOverride(name = "path", column = @Column(name = "file_path", nullable = false))
	private FileReference file;

	// hibernate constructor
	protected CloseUpImage() {}

	public CloseUpImage(FileReference file) {
		super(LocalDateTime.now());
		this.file = file;
	}

	public FileReference getFile() {
		return file;
	}
}
