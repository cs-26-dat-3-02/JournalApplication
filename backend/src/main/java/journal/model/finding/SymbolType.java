package journal.model.finding;

import journal.model.FileReference;

/* Predefined symbol from the journal card. It describes what all findings of that type have in common. */
public class SymbolType {

	public enum Category {
		SKIN,
		NAIL,
		OTHER
	}

	private final String name;
	private final Category category;
	private final FileReference icon;

	public SymbolType(String name, Category category, FileReference icon) {
		this.name = name;
		this.category = category;
		this.icon = icon;
	}

	public String getName() {
		return name;
	}

	public Category getCategory() {
		return category;
	}

	public FileReference getIcon() {
		return icon;
	}
}

