package journal.api;

import journal.SecurityConfig.IsFcp;
import journal.function.AccessControl;
import journal.function.FileStorage;
import journal.model.FileReference;
import journal.model.organisation.Clinic;
import journal.model.organisation.Patient;
import journal.repository.ClinicRepository;
import journal.repository.FindingRegistrationRepository;
import journal.repository.JournalNoteRepository;
import journal.repository.PatientRepository;
import journal.repository.SymbolTypeRepository;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.MediaTypeFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

/** Serves stored files, e.g. photos, by the path in their {@code FileReference}. */
@RestController
@IsFcp
@Transactional(readOnly = true)
public class FileController {

	private final FileStorage files;
	private final AccessControl accessControl;
	private final SymbolTypeRepository symbolTypes;
	private final ClinicRepository clinics;
	private final PatientRepository patients;
	private final JournalNoteRepository notes;
	private final FindingRegistrationRepository registrations;

	public FileController(
			FileStorage files,
			AccessControl accessControl,
			SymbolTypeRepository symbolTypes,
			ClinicRepository clinics,
			PatientRepository patients,
			JournalNoteRepository notes,
			FindingRegistrationRepository registrations) {
		this.files = files;
		this.accessControl = accessControl;
		this.symbolTypes = symbolTypes;
		this.clinics = clinics;
		this.patients = patients;
		this.notes = notes;
		this.registrations = registrations;
	}

	@GetMapping("/api/files/{*path}")
	public ResponseEntity<Resource> file(@PathVariable String path) {
		String reference = path.substring(1);
		checkAccess(reference);
		byte[] content = files.read(new FileReference(reference))
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "File not found"));
		MediaType type = MediaTypeFactory.getMediaType(reference).orElse(MediaType.APPLICATION_OCTET_STREAM);
		return ResponseEntity.ok().contentType(type).body(new ByteArrayResource(content));
	}

	/*
	 * Symbol icons are shared by all clinics. Every other file belongs to one clinic through the
	 * row that refers to it, and a file no row refers to is not served at all.
	 */
	private void checkAccess(String path) {
		if (symbolTypes.existsByIconPath(path)) {
			return;
		}
		Clinic owner = clinics.findByLogoPath(path)
				.or(() -> patients.findByConsentSignaturePath(path).map(Patient::getClinic))
				.or(() -> notes.findByOverviewImagesPhotoPath(path)
						.map(n -> n.getPatient().getClinic()))
				.or(() -> registrations
						.findByCloseUpsFilePath(path)
						.map(r -> r.getNote().getPatient().getClinic()))
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "File not found"));
		accessControl.checkAccess(owner);
	}
}
