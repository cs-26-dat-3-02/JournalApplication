package journal.api;

import java.io.IOException;
import java.util.List;
import journal.api.json.JournalNoteJson;
import journal.api.json.Names;
import journal.api.json.PatientOverviewJson;
import journal.function.JournalAdministration;
import journal.function.PatientAdministration;
import journal.model.FileReference;
import journal.model.JournalField;
import journal.model.Language;
import journal.model.journal.JournalPeriod;
import journal.model.organisation.Patient;
import journal.model.organisation.PatientData;
import journal.repository.PatientRepository;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

/**
 * A patient's overview and journal. Transactional because open-in-view is off: lazy
 * associations are read while mapping to JSON.
 */
@RestController
@RequestMapping("/api/patients/{patientId}")
@Transactional(readOnly = true)
public class PatientController {

	private final PatientRepository patients;
	private final PatientAdministration patientAdministration;
	private final JournalAdministration journalAdministration;
	private final FileStorage fileStorage;

	public PatientController(
			PatientRepository patients,
			PatientAdministration patientAdministration,
			JournalAdministration journalAdministration,
			FileStorage fileStorage) {
		this.patients = patients;
		this.patientAdministration = patientAdministration;
		this.journalAdministration = journalAdministration;
		this.fileStorage = fileStorage;
	}

	// remember gets put on top requestmapping so full address is /api/patients/{patientId}/overview
	@GetMapping("/overview")
	public PatientOverviewJson overview(@PathVariable long patientId) {
		return PatientOverviewJson.of(patientAdministration.getPatientOverview(find(patientId)));
	}

	@PostMapping(value = "/consent", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
	@ResponseStatus(HttpStatus.NO_CONTENT)
	@Transactional
	public void registerConsent(
			@PathVariable long patientId,
			@RequestPart("signature") MultipartFile signature,
			@RequestParam("language") String language,
			@RequestPart(value = "data", required = false) PatientData data)
			throws IOException {
		Patient patient = find(patientId);
		if (patient.getState() != Patient.State.PENDING) {
			throw new IllegalStateException("Patient has already given consent");
		}
		Language consentLanguage = Names.parse(Language.class, language);
		FileReference storedSignature = fileStorage.storeConsentSignature(patientId, signature);
		patientAdministration.registerConsent(patient, storedSignature, consentLanguage, data);
	}

	@GetMapping("/journal-notes")
	public List<JournalNoteJson> journalHistory(@PathVariable long patientId) {
		return journalAdministration.getJournalHistory(find(patientId)).stream()
				.map(JournalNoteJson::of)
				.toList();
	}
	// All approved notes in a certain period.
	@GetMapping("/combined-journal")
	public List<JournalNoteJson> combinedJournal(
			@PathVariable long patientId, @RequestParam String field, @RequestParam String period) {
		return journalAdministration
				.getCombinedJournal(
						find(patientId),
						Names.parse(JournalField.class, field),
						Names.parse(JournalPeriod.class, period))
				.stream()
				.map(JournalNoteJson::of)
				.toList();
	}

	private Patient find(long id) {
		return patients.findById(id)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Patient not found"));
	}
}
