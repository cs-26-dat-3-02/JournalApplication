package journal.api.json;

import journal.model.finding.SymbolType;

public record SymbolTypeJson(Long id, String name, String category, String icon) {

	public static SymbolTypeJson of(SymbolType s) {
		return new SymbolTypeJson(s.getId(), s.getName(), Names.of(s.getCategory()), Names.path(s.getIcon()));
	}
}
