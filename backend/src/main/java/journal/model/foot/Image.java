package journal.model.foot;

import java.time.LocalDateTime;

import jakarta.persistence.MappedSuperclass;

@MappedSuperclass 
public abstract class Image {

	private LocalDateTime timestamp;

	public Image(){
		this.timestamp = LocalDateTime.now();
}
	public LocalDateTime getTimestamp() {
		return timestamp;
	}
}

