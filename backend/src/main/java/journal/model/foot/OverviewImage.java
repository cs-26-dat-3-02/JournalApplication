package journal.model.foot;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import journal.model.FileReference;
import journal.model.View;

@Entity 
public class OverviewImage extends Image {
	@Id @GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Enumerated (EnumType.STRING) private Foot foot;
	@Enumerated (EnumType.STRING) private View view;
	@Enumerated private FileReference photo;

	protected OverviewImage() {}

	public OverviewImage(Foot foot, View view, FileReference photo) {
		this.foot = foot;
		this.view = view;
		this.photo = photo;
	}

	public Foot getFoot() {
		return foot;
	}

	public View getView() {
		return view;
	}
	public FileReference getPhoto() {
		return photo;
	}
	public Long getId() {
		return id;
	}
}
