package journal.api;

import java.util.List;
import journal.SecurityConfig.IsSystemAdmin;
import journal.api.json.ClinicListItemJson;
import journal.api.json.CreateClinicRequest;
import journal.api.json.UpdateClinicRequest;
import journal.function.SystemAdministration;
import journal.model.organisation.Clinic;
import journal.model.organisation.ClinicData;
import journal.repository.ClinicRepository;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

/** The clinics in the system. Only a system administrator may call these endpoints. */
@RestController
@RequestMapping("/api/system/clinics")
@IsSystemAdmin
public class SystemController {

	private final SystemAdministration systemAdministration;
	private final ClinicRepository clinicRepository;

	public SystemController(SystemAdministration systemAdministration, ClinicRepository clinicRepository) {
		this.systemAdministration = systemAdministration;
		this.clinicRepository = clinicRepository;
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

	/** "Rediger klinik": PUT /api/system/clinics/{clinicId}. Answers 204 No Content. */
	@PutMapping("/{clinicId}")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	public void edit(@PathVariable long clinicId, @RequestBody UpdateClinicRequest request) {
		systemAdministration.editClinic(
				find(clinicId),
				new ClinicData(request.name(), request.address(), request.phone(), null),
				request.retentionPeriod());
	}

	/** "Deaktivér klinik": POST /api/system/clinics/{clinicId}/deactivate. Answers 204 No Content. */
	@PostMapping("/{clinicId}/deactivate")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	public void deactivate(@PathVariable long clinicId) {
		systemAdministration.deactivateClinic(find(clinicId));
	}

	/** The clinic with `id`, or 404 Not Found if there is none. */
	private Clinic find(long id) {
		return clinicRepository
				.findById(id)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Clinic not found"));
	}
}
