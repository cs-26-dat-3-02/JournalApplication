package journal.repository;

import journal.model.journal.JournalNote;
import org.springframework.data.jpa.repository.JpaRepository;

public interface JournalNoteRepository extends JpaRepository<JournalNote, Long> {}
