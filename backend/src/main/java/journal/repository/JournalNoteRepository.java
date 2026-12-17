package journal.repository;

import java.util.Optional;
import journal.model.journal.JournalNote;
import org.springframework.data.jpa.repository.JpaRepository;

public interface JournalNoteRepository extends JpaRepository<JournalNote, Long> {
	Optional<JournalNote> findByOverviewImagesId(long overviewImageId);

	Optional<JournalNote> findByOverviewImagesPhotoPath(String path);
}
