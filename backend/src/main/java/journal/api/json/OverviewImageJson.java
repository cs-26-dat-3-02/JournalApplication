package journal.api.json;

import java.time.LocalDateTime;
import journal.model.foot.OverviewImage;

/** A foot seen from one view. {@code photo} is {@code null} until a photo is taken; findings can be marked anyway. */
public record OverviewImageJson(Long id, LocalDateTime timestamp, String view, String photo, Long footId) {

	public static OverviewImageJson of(OverviewImage i) {
		return new OverviewImageJson(
				i.getId(),
				i.getTimestamp(),
				Names.of(i.getView()),
				Names.path(i.getPhoto()),
				i.getFoot().getId());
	}
}
