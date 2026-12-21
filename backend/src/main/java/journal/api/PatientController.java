package journal.api;

import java.io.IOException;
import java.util.EnumSet;
import java.util.List;
import java.util.Set;
import journal.SecurityConfig.IsFcp;
import journal.api.export.PersonalDataExport;
import journal.api.export.PersonalDataExport.ExportFile;
import journal.api.json.FindingJson;
import journal.api.json.JournalNoteJson;
import journal.api.json.Names;
import journal.api.json.PatientOverviewJson;
import journal.function.AccessControl;
import journal.function.ExportContent;
import journal.function.ExportFormat;
import journal.function.FindingAdministration;
import journal.function.JournalAdministration;
import journal.function.PatientAdministration;
import journal.model.JournalField;
import journal.model.Language;
import journal.model.View;
import journal.model.foot.Foot;
import journal.model.journal.JournalPeriod;
import journal.model.organisation.HealthEntry;
import journal.model.organisation.HealthEntryData;
import journal.model.organisation.Patient;
import journal.model.organisation.PatientData;
import journal.model.organisation.UserAccount;
import journal.repository.PatientRepository;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.json.JsonMapper;

/**
 * A patient's overview, consent, health data, export, and journal. Transactional because
 * open-in-view is off and lazy associations are read while mapping to JSON.
 */
@RestController
@RequestMapping("/api/patients/{patientId}")
@Transactional(readOnly = true)
@IsFcp
public class PatientController {

	/**
	 * The JSON part of a consent registration; the signature is sent as a file next to it.
	 *
	 * @param language the language the consent was shown in, e.g. {@code "da"}
	 * @param wording the wording shown on the consent screen, if the client sends it
	 * @param data the master data from the consent form
	 */
	public record ConsentRequest(String language, String wording, PatientData data) {}

	/**
	 * What the patient asked to get, e.g. {@code {"contents": ["consent"], "format": "pdf"}}.
	 *
	 * @param contents the parts to include, as {@link ExportContent} names in the frontend's form
	 * @param format {@code "pdf"} or {@code "zip"}
	 */
	public record ExportRequest(List<String> contents, String format) {}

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
	private final FindingAdministration findingAdministration;
	private final AccessControl accessControl;
	private final PersonalDataExport personalDataExport;
	private final JsonMapper json;

	public PatientController(
			PatientRepository patients,
			PatientAdministration patientAdministration,
			JournalAdministration journalAdministration,
			FindingAdministration findingAdministration,
			AccessControl accessControl,
			PersonalDataExport personalDataExport,
			JsonMapper json) {
		this.patients = patients;
		this.patientAdministration = patientAdministration;
		this.journalAdministration = journalAdministration;
		this.findingAdministration = findingAdministration;
		this.accessControl = accessControl;
		this.personalDataExport = personalDataExport;
		this.json = json;
	}

	/** Everything the patient overview shows. */
	@GetMapping("/overview")
	public PatientOverviewJson overview(@PathVariable long patientId) {
		return PatientOverviewJson.of(patientAdministration.getPatientOverview(find(patientId)));
	}

	/** The active findings on one foot from one view, so they can be shown as marks on the image. */
	@GetMapping("/findings")
	public List<FindingJson> activeFindings(
			@PathVariable long patientId, @RequestParam String side, @RequestParam String view) {
		return findingAdministration
				.getActiveFinding(find(patientId), Names.parse(Foot.Side.class, side), Names.parse(View.class, view))
				.stream()
				.map(FindingJson::of)
				.toList();
	}

	/** All the patient's notes, newest first, drafts included. */
	@GetMapping("/journal-notes")
	public List<JournalNoteJson> journalHistory(@PathVariable long patientId) {
		return journalAdministration.getJournalHistory(find(patientId)).stream()
				.map(JournalNoteJson::of)
				.toList();
	}

	/**
	 * The combined journal: the approved notes with text in one field, oldest first.
	 *
	 * @param field e.g. {@code "treatmentPlan"}
	 * @param period e.g. {@code "lastThreeMonths"}, see {@link JournalPeriod}
	 */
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

	/**
	 * Registers the patient's consent, so the patient becomes active.
	 *
	 * <p>Sent as multipart because the signature is a file: the part {@code signature} is the image
	 * and {@code consent} is a {@link ConsentRequest} as JSON. The JSON is a plain text field, so
	 * React Native can send it without a content type per part.
	 *
	 * @param patientId the patient who consents
	 * @param signature the signature drawn on the tablet, as a PNG or JPEG
	 * @param consent a {@link ConsentRequest} as JSON
	 * @throws IllegalArgumentException if the JSON, language or signature is invalid, answered with 400
	 * @throws ResponseStatusException with 404 if the patient does not exist
	 */
	@PostMapping(path = "/consentRegistration", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
	@ResponseStatus(HttpStatus.NO_CONTENT)
	@Transactional
	public void consentRegistration(
			@PathVariable long patientId,
			@RequestPart("signature") MultipartFile signature,
			@RequestParam("consent") String consent)
			throws IOException {
		Patient patient = find(patientId);
		ConsentRequest body;
		try {
			body = json.readValue(consent, ConsentRequest.class);
		} catch (JacksonException e) {
			throw new IllegalArgumentException("Invalid consent: " + e.getOriginalMessage());
		}
		patientAdministration.registerConsent(
				patient,
				signature.getBytes(),
				Names.parse(Language.class, body.language()),
				body.wording(),
				body.data());
	}

	/**
	 * Withdraws the patient's consent, which deletes the patient permanently, as the design's "Træk
	 * samtykke tilbage" says.
	 *
	 * @param patientId the patient who withdraws consent
	 * @throws ResponseStatusException with 404 if the patient does not exist
	 */
	@PostMapping("/consentWithdrawal")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	@Transactional
	public void consentWithdrawal(@PathVariable long patientId) {
		patientAdministration.withdrawConsent(find(patientId));
	}

	/** Replaces the patient's health data with {@code body}; entries left out are deleted. */
	@PostMapping("/health")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	@Transactional
	public void updateHealthData(@PathVariable long patientId, @RequestBody List<HealthEntryRequest> body) {
		patientAdministration.updatePatientHealthData(
				find(patientId), body.stream().map(HealthEntryRequest::toData).toList());
	}

	/** Updates the patient's master data. Fields left out keep their value. */
	@PostMapping("/master")
	@Transactional
	public void updateMasterData(@PathVariable long patientId, @RequestBody PatientData body) {
		var patient = find(patientId);

		patientAdministration.updateMasterData(patient, body);
	}

	/** Deletes the patient permanently, which is only allowed at the patient's own request. */
	@PostMapping("/deletion")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	@Transactional
	public void deletePatient(@PathVariable long patientId, @RequestParam boolean requestedByPatient) {
		var patient = find(patientId);
		patientAdministration.deletePatient(patient, requestedByPatient);
	}

	/**
	 * Exports the patient's personal data, as the design's "Eksportér persondata".
	 *
	 * <p>Answers with the file itself as a download instead of storing it, so no copy of the data is
	 * left behind on the server.
	 *
	 * @param patientId the patient whose data is exported
	 * @param body the parts to include and the format
	 * @return the PDF or ZIP, with its content type and a file name in {@code Content-Disposition}
	 * @throws IllegalArgumentException if no part is chosen or a name is unknown, answered with 400
	 * @throws ResponseStatusException with 404 if the patient does not exist
	 */
	@PostMapping("/personalData")
	public ResponseEntity<byte[]> exportPersonalData(@PathVariable long patientId, @RequestBody ExportRequest body) {
		Set<ExportContent> contents = EnumSet.noneOf(ExportContent.class);
		for (String content : body.contents() == null ? List.<String>of() : body.contents()) {
			contents.add(Names.parse(ExportContent.class, content));
		}
		ExportFile file =
				personalDataExport.export(find(patientId), contents, Names.parse(ExportFormat.class, body.format()));
		return ResponseEntity.ok()
				.contentType(MediaType.parseMediaType(file.contentType()))
				.header(
						HttpHeaders.CONTENT_DISPOSITION,
						ContentDisposition.attachment()
								.filename(file.name())
								.build()
								.toString())
				.body(file.content());
	}

	/** Loads the patient and checks that they belong to the user's clinic. */
	private Patient find(long id) {
		Patient patient = patients.findById(id)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Patient not found"));
		accessControl.checkAccess(patient.getClinic());
		return patient;
	}

	/**
	 * Starts a note, or continues the practitioner's existing draft for the patient.
	 *
	 * <p>The patient's row is locked while this runs. Two requests at the same time, e.g. a double tap, then
	 * wait for each other, so the second finds the first one's draft instead of creating another.
	 */
	@PostMapping("/journal-notes")
	@ResponseStatus(HttpStatus.CREATED)
	@Transactional
	public JournalNoteJson createJournalNote(
			@PathVariable long patientId, @AuthenticationPrincipal UserAccount.UserData userData) {
		var practitioner = accessControl.currentPractitioner(userData);
		Patient patient = patients.findForJournalNoteCreation(patientId)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Patient not found"));
		accessControl.checkAccess(patient.getClinic());
		return JournalNoteJson.of(journalAdministration.createJournalNote(patient, practitioner));
	}
}
