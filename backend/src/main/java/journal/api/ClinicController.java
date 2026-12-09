package journal.api;

import java.util.List;

import journal.api.json.ClinicOverviewJson;
import journal.api.json.JournalNoteJson;
import journal.api.json.Names;
import journal.api.json.PatientJson;
import journal.api.json.PatientOverviewJson;
import journal.SecurityConfig.IsFCP;
import journal.function.AccessControl;
import journal.function.ClinicAdministration;
import journal.function.JournalAdministration;
import journal.function.PatientAdministration;
import journal.model.JournalField;
import journal.model.journal.JournalPeriod;
import journal.model.organisation.Clinic;
import journal.model.organisation.ClinicOverview;
import journal.model.organisation.Patient;
import journal.repository.ClinicRepository;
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
@RequestMapping("/api/clinics/{clinicId}")
@Transactional(readOnly = true)
@IsFCP
public class ClinicController {

  /**
   * What "Opret patient" sends; the rest is filled in when the patient consents.
   *
   * @param firstName the first name
   * @param lastName the last name
   * @param phone the phone number the clinic contacts the patient on
   * @param description a short note on why the patient came; may be empty or left out
   */
  public record CreatePatientRequest(String firstName, String lastName, String phone, String description) {}

  private final ClinicRepository clinics;
  private final ClinicAdministration clinicAdministration;
  private final PatientAdministration patientAdministration;
  private final AccessControl accessControl;

  public ClinicController(
      ClinicRepository clinics,
      ClinicAdministration clinicAdministration,
      PatientAdministration patientAdministration,
      AccessControl accessControl) {
    this.clinics = clinics;
    this.clinicAdministration = clinicAdministration;
    this.patientAdministration = patientAdministration;
    this.accessControl = accessControl;
  }

  @GetMapping("/overview")
  public ClinicOverviewJson overview(@PathVariable long clinicId) {
    return ClinicOverviewJson.of(clinicAdministration.getClinicOverview(find(clinicId)));
  }

  @GetMapping("/patients")
  public List<PatientJson> searchPatients(
      @PathVariable long clinicId,
      @RequestParam(defaultValue = "") String query,
      @RequestParam(defaultValue = "all") String filter) {
    return patientAdministration
        .searchPatient(find(clinicId), query, Names.parse(journal.model.organisation.PatientFilter.class, filter))
        .stream()
        .map(PatientJson::of)
        .toList();
  }

  /**
   * Creates a patient in the clinic before the patient has consented, as "Opret patient" does.
   *
   * <p>The patient is created under the clinic, since a patient always belongs to one. The answer
   * includes the new id, which the app needs to register the consent.
   *
   * @param clinicId the clinic the patient is created in
   * @param body the names, phone and description
   * @return the new patient, pending consent
   * @throws IllegalArgumentException if a name or the phone is missing or invalid, answered with 400
   * @throws ResponseStatusException with 404 if the clinic does not exist
   */
  @PostMapping("/patients")
  @ResponseStatus(HttpStatus.CREATED)
  @Transactional
  public PatientJson createPatient(@PathVariable long clinicId, @RequestBody CreatePatientRequest body) {
    return PatientJson.of(patientAdministration.createPatient(
        find(clinicId), body.firstName(), body.lastName(), body.phone(), body.description()));
  }

  private Clinic find(long id) {
    Clinic clinic = clinics.findById(id)
        .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Clinic not found"));
    accessControl.checkAccess(clinic);
    return clinic;
  }
}
