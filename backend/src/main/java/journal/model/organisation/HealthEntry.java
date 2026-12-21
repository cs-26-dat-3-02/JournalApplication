package journal.model.organisation;

import jakarta.persistence.Column;
import jakarta.persistence.Convert;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import journal.security.EncryptedStringConverter;

/** An allergy, diagnosis or medication in a patient's health data. */
@Entity
public class HealthEntry {

	public enum Category {
		ALLERGY,
		DIAGNOSIS,
		MEDICATION
	}

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Enumerated(EnumType.STRING)
	@Column(nullable = false)
	private Category category;

	@Column(nullable = false)
	@Convert(converter = EncryptedStringConverter.class)
	private String name;

	@Convert(converter = EncryptedStringConverter.class)
	private String description;

	private boolean important;

	protected HealthEntry() {}

	public HealthEntry(HealthEntryData data) {
		update(data);
	}

	/** Overwrites the entry with what was submitted. */
	public void update(HealthEntryData data) {
		this.category = data.category();
		this.name = data.name();
		this.description = data.description();
		this.important = data.important();
	}

	public Long getId() {
		return id;
	}

	public Category getCategory() {
		return category;
	}

	public String getName() {
		return name;
	}

	public String getDescription() {
		return description;
	}

	/** Important entries are shown on the patient overview. */
	public boolean isImportant() {
		return important;
	}
}
