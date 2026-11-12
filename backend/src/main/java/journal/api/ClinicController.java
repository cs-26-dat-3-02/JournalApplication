package journal.api;

import journal.api.json.ClinicOverviewJson;
import journal.function.JournalAdministration;
import journal.function.ClinicAdministration;
import journal.model.organisation.Clinic;
import journal.repository.ClinicRepository;

import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/clinic/{clinicId}")
@Transactional(readOnly = true)
public class ClinicController {

  private final ClinicRepository clinics;
  private final ClinicAdministration clinicAdministration;

  public ClinicController(
      ClinicRepository clinics,
      ClinicAdministration clinicAdministration,
      JournalAdministration journalAdministration) {
    this.clinics = clinics;
    this.clinicAdministration = clinicAdministration;
  }

  @GetMapping("/overview")
  public ClinicOverviewJson overview(@PathVariable long clinicId) {
    return ClinicOverviewJson.of(clinicAdministration.getClinicOverview(find(clinicId)));
  }

  private Clinic find(long id) {
    return clinics.findById(id)
        .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Clinic not found"));
  }
}
