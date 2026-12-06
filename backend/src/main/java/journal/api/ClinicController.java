package journal.api;

import java.util.List;

import journal.api.json.ClinicOverviewJson;
import journal.api.json.JournalNoteJson;
import journal.api.json.Names;
import journal.api.json.PatientJson;
import journal.api.json.PatientOverviewJson;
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
public class ClinicController {

  /** What "Opret patient" sends; the rest is filled in when the patient consents. */
  public record CreatePatientRequest(String firstName, String lastName, String phone, String description) {}

  private final ClinicRepository clinics;
  private final ClinicAdministration clinicAdministration;
  private final PatientAdministration patientAdministration;

  public ClinicController(
      ClinicRepository clinics,
      ClinicAdministration clinicAdministration,
      PatientAdministration patientAdministration) {
    this.clinics = clinics;
    this.clinicAdministration = clinicAdministration;
    this.patientAdministration = patientAdministration;
  }

  @GetMapping("/overview")
  public ClinicOverviewJson overview(@PathVariable long clinicId) {
    return ClinicOverviewJson.of(clinicAdministration.getClinicOverview(find(clinicId)));
  }

  /** Creates a pending patient in the clinic and answers with it, including its new id. */
  @PostMapping("/patients")
  @ResponseStatus(HttpStatus.CREATED)
  @Transactional
  public PatientJson createPatient(@PathVariable long clinicId, @RequestBody CreatePatientRequest body) {
    return PatientJson.of(patientAdministration.createPatient(
        find(clinicId), body.firstName(), body.lastName(), body.phone(), body.description()));
  }

  private Clinic find(long id) {
    return clinics.findById(id)
        .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Clinic not found"));
  }
}
