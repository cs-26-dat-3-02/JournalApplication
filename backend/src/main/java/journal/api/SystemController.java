package journal.api;

import java.util.List;
import journal.SecurityConfig.IsSystemAdmin;
import journal.api.json.ClinicListItemJson;
import journal.function.SystemAdministration;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/** The clinics in the system. Only a system administrator may call these endpoints. */
@RestController
@RequestMapping("/api/system/clinics")
@IsSystemAdmin
public class SystemController {

	private final SystemAdministration systemAdministration;

	public SystemController(SystemAdministration systemAdministration) {
		this.systemAdministration = systemAdministration;
	}

	/** The list on the system settings page: GET /api/system/clinics?search=... */
	@GetMapping
	public List<ClinicListItemJson> list(@RequestParam(required = false) String search) {
		return systemAdministration.getClinics(search).stream()
				.map(item -> ClinicListItemJson.of(item))
				.toList();
	}
}
