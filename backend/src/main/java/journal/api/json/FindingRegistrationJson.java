package journal.api.json;

import java.util.List;
import journal.model.Point;
import journal.model.finding.FindingRegistration;

public record FindingRegistrationJson(
		Long id,
		FindingJson finding,
		String type,
		Point position,
		String objective,
		String treatmentPlan,
		Long overviewImageId,
		List<CloseUpImageJson> closeUps) {

	public static FindingRegistrationJson of(FindingRegistration r) {
		return new FindingRegistrationJson(
				r.getId(),
				FindingJson.of(r.getFinding()),
				Names.of(r.getType()),
				r.getPosition(),
				Names.text(r.getObjective()),
				Names.text(r.getTreatmentPlan()),
				r.getMarkedOn() == null ? null : r.getMarkedOn().getId(),
				r.getCloseUps().stream().map(CloseUpImageJson::of).toList());
	}
}
