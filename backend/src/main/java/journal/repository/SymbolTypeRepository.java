package journal.repository;

import journal.model.finding.SymbolType;
import org.springframework.data.jpa.repository.JpaRepository;

/** The kinds of findings. */
public interface SymbolTypeRepository extends JpaRepository<SymbolType, Long> {
	/** Whether a file is an icon, which every clinic may see. */
	boolean existsByIconPath(String path);
}
