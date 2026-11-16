package journal.api;

import java.util.List;
import journal.api.json.FindingRegistrationJson;
import journal.function.FindingAdministration;
import journal.model.finding.Finding;
import journal.repository.FindingRepository;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

/** A finding's development across consultations. */
@RestController
@RequestMapping("/api/findings/{findingId}")
@Transactional(readOnly = true)
public class FindingController {

	private final FindingRepository findings;
	private final FindingAdministration findingAdministration;

	public FindingController(FindingRepository findings, FindingAdministration findingAdministration) {
		this.findings = findings;
		this.findingAdministration = findingAdministration;
	}

	@GetMapping("/registrations")
	public List<FindingRegistrationJson> history(@PathVariable long findingId) {
		Finding finding = findings.findById(findingId)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Finding not found"));
		return findingAdministration.getFindingHistory(finding).stream()
				.map(FindingRegistrationJson::of)
				.toList();
	}
}
