package journal.repository;

import journal.model.finding.SymbolType;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SymbolTypeRepository extends JpaRepository<SymbolType, Long> {
	boolean existsByIconPath(String path);
}
