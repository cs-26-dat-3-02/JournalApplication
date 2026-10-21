package journal.model.organisation;

public class HealthEntry {

	public enum Category {
		ALLERGY,
		DIAGNOSIS,
		MEDICATION
	}

	private Category category;
	private String name;
	private String description;
	private boolean important;
}
