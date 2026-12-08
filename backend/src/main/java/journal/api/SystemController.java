package journal.api;

import java.util.List;
import journal.SecurityConfig.IsSystemAdmin;
import journal.api.json.ClinicListItemJson;
import journal.api.json.CreateClinicRequest;
import journal.function.SystemAdministration;
import journal.model.organisation.ClinicData;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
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

	/** "Opret klinik": POST /api/system/clinics. Answers 201 Created with no body. */
	@PostMapping
	@ResponseStatus(HttpStatus.CREATED)
	public void create(@RequestBody CreateClinicRequest request) {
		systemAdministration.createClinic(
				new ClinicData(request.name(), request.address(), request.phone(), null),
				request.retentionPeriod(),
				request.adminFirstName(),
				request.adminLastName(),
				request.adminEmail(),
				request.adminPassword());
	}
}
