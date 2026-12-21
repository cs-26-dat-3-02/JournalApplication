package journal.repository;

import java.util.Optional;
import journal.model.journal.JournalNote;
import org.springframework.data.jpa.repository.JpaRepository;

/** Journal notes. */
public interface JournalNoteRepository extends JpaRepository<JournalNote, Long> {
	/** The note an overview image belongs to. */
	Optional<JournalNote> findByOverviewImagesId(long overviewImageId);

	/** The note that has a photo, used to decide who may see the file. */
	Optional<JournalNote> findByOverviewImagesPhotoPath(String path);
}
