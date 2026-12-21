package journal.model.foot;

import jakarta.persistence.AttributeOverride;
import jakarta.persistence.Column;
import jakarta.persistence.Embedded;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import java.time.LocalDateTime;
import java.util.Objects;
import journal.model.FileReference;
import journal.model.View;

/**
 * A whole foot from one view. Findings are marked on it.
 *
 * <p>Every note has four from the start, one for each foot and view, also before any photo is taken.
 */
@Entity
public class OverviewImage extends Image {

	@Enumerated(EnumType.STRING)
	@Column(nullable = false)
	private View view;

	@Embedded
	@AttributeOverride(name = "path", column = @Column(name = "photo_path"))
	private FileReference photo;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "foot_id")
	private Foot foot;

	protected OverviewImage() {}

	public OverviewImage(Foot foot, View view) {
		super(LocalDateTime.now());
		this.foot = foot;
		this.view = view;
	}

	void setPhoto(FileReference photo) {
		this.photo = Objects.requireNonNull(photo);
	}

	void clearPhoto() {
		this.photo = null;
	}

	public View getView() {
		return view;
	}

	/** The photo, or {@code null} if none has been taken. */
	public FileReference getPhoto() {
		return photo;
	}

	public Foot getFoot() {
		return foot;
	}

	/** Sets the photo, or removes it if {@code file} is {@code null}. */
	public void usePhoto(FileReference file, LocalDateTime takenAt) {
		if (file == null) {
			clearPhoto();
		} else {
			setPhoto(file);
		}
		setTimestamp(Objects.requireNonNull(takenAt));
	}
}
