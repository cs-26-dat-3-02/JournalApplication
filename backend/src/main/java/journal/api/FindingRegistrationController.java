package journal.api;

import journal.function.FindingAdministration;
import journal.model.finding.FindingRegistration;
import journal.repository.FindingRegistrationRepository;
import org.springframework.http.HttpStatus;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;


@RestController
@RequestMapping("/api/finding-registrations/{registrationId}")
@Transactional(readOnly = true)
public class FindingRegistrationController {
    
    public record DescribeRequest(String placement, String objective, String plan) {}

    private final FindingRegistrationRepository registrations;
    private final FindingAdministration findingAdministration;

    public FindingRegistrationController(FindingRegistrationRepository registrations, FindingAdministration findingAdministration) {
        this.registrations = registrations;
        this.findingAdministration = findingAdministration;
    }

    @PatchMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void describe(@PathVariable long registrationId, @RequestBody DescribeRequest request) {
        findingAdministration.describeFinding(find(registrationId), request.placement(), request.objective(), request.plan());
    }

    @DeleteMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    @Transactional
    public void remove(@PathVariable long registrationId) {
        findingAdministration.removeFinding(find(registrationId));
    } 

    private FindingRegistration find(long id) {
        return registrations.findById(id)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Registration not found"));
    }
}
