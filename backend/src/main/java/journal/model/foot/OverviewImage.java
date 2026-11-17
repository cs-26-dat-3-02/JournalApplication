package journal.model.foot;

import journal.model.FileReference;
import journal.model.View;
import journal.model.journal.JournalNote;

/** The image of one foot and view that findings are maked on. Without a photo, the drawing of the foot is shown. **/
public class OverviewImage extends Image {

	private final View view;
	private final Foot foot;
	private final JournalNote note;
	private FileReference photo;

	public OverviewImage(JournalNote note, Foot foot, View view, FileReference photo) {
		this.note = note;
		this.foot = foot;
		this.view = view;
		this.photo = photo;
	}

	public JournalNote getNote() {
		return note;
	}

	public Foot getFoot() {
		return foot;
	}

	public View getView() {
		return view;
	}

	/* The photo, or null when the drawing of the foot is used. */
	public FileReference getPhoto() {
		return photo;
	}

	public void replacePhoto(FileReference photo) {
		this.photo = photo;
	}
}
