package journal.model.organisation;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;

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
	private String name;

	private String description;
	private boolean important;

	protected HealthEntry() {}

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
