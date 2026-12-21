package journal.api;

import java.io.IOException;
import journal.SecurityConfig.IsFcp;
import journal.api.json.CloseUpImageJson;
import journal.function.AccessControl;
import journal.function.FileStorage;
import journal.function.FindingAdministration;
import journal.model.FileReference;
import journal.model.finding.FindingRegistration;
import journal.model.foot.CloseUpImage;
import journal.repository.FindingRegistrationRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.unit.DataSize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

/** One finding in one draft note: its description, close-up photos and removal, step 4 of a consultation. */
@RestController
@RequestMapping("/api/finding-registrations/{registrationId}")
@Transactional(readOnly = true)
@IsFcp
public class FindingRegistrationController {

	/** What "Gem fund" sends. {@code placement} is saved on the finding, the rest on this registration. */
	public record DescribeRequest(String placement, String objective, String plan) {}

	private final FindingRegistrationRepository registrations;
	private final FindingAdministration findingAdministration;
	private final FileStorage fileStorage;
	private final AccessControl accessControl;
	private final DataSize maxImageSize;

	public FindingRegistrationController(
			FindingRegistrationRepository registrations,
			FindingAdministration findingAdministration,
			FileStorage fileStorage,
			AccessControl accessControl,
			@Value("${journal.max-image-size}") DataSize maxImageSize) {
		this.registrations = registrations;
		this.findingAdministration = findingAdministration;
		this.fileStorage = fileStorage;
		this.accessControl = accessControl;
		this.maxImageSize = maxImageSize;
	}

	/** Saves what the practitioner wrote about the finding. */
	@PatchMapping
	@ResponseStatus(HttpStatus.NO_CONTENT)
	@Transactional
	public void describe(@PathVariable long registrationId, @RequestBody DescribeRequest request) {
		findingAdministration.describeFinding(
				find(registrationId), request.placement(), request.objective(), request.plan());
	}

	/**
	 * Uploads a close-up photo.
	 *
	 * @throws IllegalArgumentException if the file is empty, too large or not a PNG or JPEG, answered with 400
	 */
	@PostMapping(value = "/close-ups", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
	@ResponseStatus(HttpStatus.CREATED)
	@Transactional
	public CloseUpImageJson uploadCloseUp(@PathVariable long registrationId, @RequestParam("file") MultipartFile file)
			throws IOException {
		if (file == null || file.isEmpty()) {
			throw new IllegalArgumentException("Image file is required");
		}
		if (file.getSize() > maxImageSize.toBytes()) {
			throw new IllegalArgumentException("Image file is too large");
		}
		FindingRegistration registration = find(registrationId);
		FileReference reference = fileStorage.saveImage("closeups", file.getBytes());
		CloseUpImage closeUp = findingAdministration.uploadSubImage(registration, reference);
		return CloseUpImageJson.of(closeUp);
	}

	/** Removes the finding from the draft. A finding first seen in this draft is deleted completely. */
	@DeleteMapping
	@ResponseStatus(HttpStatus.NO_CONTENT)
	@Transactional
	public void remove(@PathVariable long registrationId) {
		findingAdministration.removeFinding(find(registrationId));
	}

	/** Loads the registration and checks that it belongs to the user's clinic. */
	private FindingRegistration find(long id) {
		FindingRegistration registration = registrations
				.findById(id)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Registration not found"));
		accessControl.checkAccess(registration.getNote().getPatient().getClinic());
		return registration;
	}
}
