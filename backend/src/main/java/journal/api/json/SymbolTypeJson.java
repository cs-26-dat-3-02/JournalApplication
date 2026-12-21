package journal.api.json;

import journal.model.finding.SymbolType;

/** A kind of finding the practitioner can choose, with the path of its icon. */
public record SymbolTypeJson(Long id, String name, String category, String icon) {

	public static SymbolTypeJson of(SymbolType s) {
		return new SymbolTypeJson(s.getId(), s.getName(), Names.of(s.getCategory()), Names.path(s.getIcon()));
	}
}
