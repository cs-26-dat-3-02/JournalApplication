package journal.api.json;

import journal.model.foot.Foot;

/** One foot. The app uses the id when it uploads an overview image. */
public record FootJson(Long id, String side) {

	public static FootJson of(Foot f) {
		return new FootJson(f.getId(), Names.of(f.getSide()));
	}
}
