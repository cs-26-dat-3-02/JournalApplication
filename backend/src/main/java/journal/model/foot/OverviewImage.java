package journal.model.foot;

import java.util.Objects;

import jakarta.persistence.AttributeOverride;
import jakarta.persistence.Column;
import jakarta.persistence.Embedded;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import journal.model.FileReference;
import journal.model.View;

/** A photo of a whole foot from one view. Findings are marked on it. */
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

	public OverviewImage(Foot foot, View view) {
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

	public FileReference getPhoto() {
		return photo;
	}

	public Foot getFoot() {
		return foot;
	}
}
