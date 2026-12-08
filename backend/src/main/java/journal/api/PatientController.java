package journal.api;

import java.util.List;
import journal.api.json.JournalNoteJson;
import journal.api.json.Names;
import journal.api.json.PatientOverviewJson;
import journal.function.ExportContent;
import journal.function.ExportFormat;
import journal.function.JournalAdministration;
import journal.function.PatientAdministration;
import journal.model.FileReference;
import journal.model.JournalField;
import journal.model.Language;
import journal.model.journal.JournalPeriod;
import journal.model.organisation.HealthEntry;
import journal.model.organisation.HealthEntryData;
import journal.model.organisation.Patient;
import journal.model.organisation.PatientData;
import journal.repository.PatientRepository;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

/**
 * A patient's overview and journal. Transactional because open-in-view is off:
 * lazy
 * associations are read while mapping to JSON.
 */
@RestController
@RequestMapping("/api/patients/{patientId}")
@Transactional(readOnly = true)
public class PatientController {

	private record ConsentRequest(FileReference signature, Language language, PatientData data) {
	}

	private record ExportDataRequest(ExportContent[] content, ExportFormat format) {
	}

	private record CreatePatientRequest(long clinicId, String name, String phone, String description) {
	}

	/** A health entry from the frontend; {@code id} is left out for a new entry. */
	public record HealthEntryRequest(Long id, String category, String name, String description, boolean important) {

		HealthEntryData toData() {
			return new HealthEntryData(
					id, Names.parse(HealthEntry.Category.class, category), name, description, important);
		}
	}

	private final PatientRepository patients;
	private final PatientAdministration patientAdministration;
	private final JournalAdministration journalAdministration;

	public PatientController(
			PatientRepository patients,
			PatientAdministration patientAdministration,
			JournalAdministration journalAdministration) {
		this.patients = patients;
		this.patientAdministration = patientAdministration;
		this.journalAdministration = journalAdministration;
	}

	// remember gets put on top requestmapping so full address is
	// /api/patients/{patientId}/overview
	@GetMapping("/overview")
	public PatientOverviewJson overview(@PathVariable long patientId) {
		return PatientOverviewJson.of(patientAdministration.getPatientOverview(find(patientId)));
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

	@PostMapping("/consentRegistration")
	@Transactional
	public void consentRegistration(@PathVariable long patientId, @RequestBody ConsentRequest body) {
		var patient = find(patientId);
		// waiting for pr #57

		// TODO HELP upload file????
		patientAdministration.registerConsent(patient, body.signature(), body.language(), body.data());

		patients.save(patient);
	}

	@PostMapping("/consentWithdrawal")
	@Transactional
	public void consentWithdrawal(@PathVariable long patientId) {
		var patient = find(patientId);

		patientAdministration.withdrawConsent(patient);
		// waiting for pr #57

		// TODO HELP delete file????

		return;
	}

	/** Replaces the patient's health data with {@code body}; entries left out are deleted. */
	@PostMapping("/health")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	@Transactional
	public void updateHealthData(@PathVariable long patientId, @RequestBody List<HealthEntryRequest> body) {
		patientAdministration.updatePatientHealthData(
				find(patientId), body.stream().map(HealthEntryRequest::toData).toList());
	}

	@PostMapping("/master")
	@Transactional
	public void updateMasterData(@PathVariable long patientId, @RequestBody PatientData body) {
		var patient = find(patientId);

		patientAdministration.updateMasterData(patient, body);
	}

	@PostMapping("/deletion")
	public void deletePatient(@PathVariable long patientId, @RequestParam boolean requestedByPatient) {
		var patient = find(patientId);
		patientAdministration.deletePatient(patient, requestedByPatient);
	}

	@PostMapping("/personalData")
	public void exportPersonalData(@PathVariable long patientId, @RequestBody ExportDataRequest body) {
		var patient = find(patientId);
		// waiting for pr #57
		// TODO HELP
	}

	@PostMapping("/patient")
	public void createPatient(@RequestBody CreatePatientRequest body) {
		// waiting for pr #57
		// TODO HELP
	}

	private Patient find(long id) {
		return patients.findById(id)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Patient not found"));
	}
}
