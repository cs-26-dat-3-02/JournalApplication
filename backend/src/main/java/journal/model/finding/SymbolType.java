package journal.model.finding;

import journal.model.FileReference;

public class SymbolType {

	public enum Category {
		SKIN,
		NAIL,
		OTHER
	}

	private String name;
	private Category category;
	private FileReference icon;
}
