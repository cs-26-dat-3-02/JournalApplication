package journal.api.json;

import java.time.LocalDate;
import journal.model.finding.Finding;

/** A finding without its history, which is fetched separately from {@code /api/findings/{id}/registrations}. */
public record FindingJson(
		Long id,
		String state,
		Long footId,
		String view,
		String placement,
		LocalDate firstRegistered,
		SymbolTypeJson symbolType) {

	public static FindingJson of(Finding f) {
		return new FindingJson(
				f.getId(),
				Names.of(f.getState()),
				f.getFoot().getId(),
				Names.of(f.getView()),
				Names.text(f.getPlacement()),
				f.firstRegistered(),
				SymbolTypeJson.of(f.getSymbolType()));
	}
}
