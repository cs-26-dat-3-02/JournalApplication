package journal.model.foot;

import jakarta.persistence.Column;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.MappedSuperclass;
import java.time.LocalDateTime;

/**
 * The id and time shared by the photos taken at a consultation.
 *
 * <p>{@code @MappedSuperclass} means there is no image table. Each subclass has its own table with these
 * columns included.
 */
@MappedSuperclass
public abstract class Image {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Column(name = "created_at", nullable = false)
	private LocalDateTime timestamp;

	protected Image() {}

	protected Image(LocalDateTime timestamp) {
		this.timestamp = timestamp;
	}

	public Long getId() {
		return id;
	}

	/** When the photo was taken. */
	public LocalDateTime getTimestamp() {
		return timestamp;
	}

	protected void setTimestamp(LocalDateTime timestamp) {
		this.timestamp = timestamp;
	}
}
