package journal.model.journal;

import jakarta.persistence.Column;
import jakarta.persistence.Convert;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import java.time.LocalDateTime;
import journal.model.JournalField;
import journal.model.organisation.FootCarePractitioner;
import journal.security.EncryptedStringConverter;

/**
 * The text a field had before it was corrected, with who corrected it and when.
 *
 * <p>The note itself always holds the newest text. The corrections are the history behind it, and they
 * have no setters, since history must not be changed. Created by {@link JournalNote#correct}.
 */
@Entity
public class Correction {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Column(name = "created_at", nullable = false)
	private LocalDateTime timestamp;

	@Enumerated(EnumType.STRING)
	@Column(nullable = false)
	private JournalField field;

	@Column(nullable = false)
	@Convert(converter = EncryptedStringConverter.class)
	private String previousText;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "made_by_id")
	private FootCarePractitioner madeBy;

	protected Correction() {}

	Correction(LocalDateTime timestamp, JournalField field, String previousText, FootCarePractitioner madeBy) {
		this.timestamp = timestamp;
		this.field = field;
		this.previousText = previousText;
		this.madeBy = madeBy;
	}

	public Long getId() {
		return id;
	}

	/** When the correction was made. */
	public LocalDateTime getTimestamp() {
		return timestamp;
	}

	public JournalField getField() {
		return field;
	}

	/** The field's text before this correction. */
	public String getPreviousText() {
		return previousText;
	}

	public FootCarePractitioner getMadeBy() {
		return madeBy;
	}
}
