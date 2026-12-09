package journal.api;

import java.util.List;
import journal.api.json.SymbolTypeJson;
import journal.function.FindingAdministration;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/symbol-types")
public class SymbolTypeController {
    
    private final FindingAdministration findingAdministration;

    public SymbolTypeController(FindingAdministration findingAdministration) {
        this.findingAdministration = findingAdministration;
    }

    @GetMapping
    public List<SymbolTypeJson> symbolTypes() {
        return findingAdministration.getSymbolTypes().stream().map(SymbolTypeJson::of).toList();
    }
}
