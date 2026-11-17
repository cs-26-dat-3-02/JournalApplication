package journal.model.foot;

import journal.model.FileReference;

public class CloseUpImage extends Image {

	private final FileReference file;

	public CloseUpImage(FileReference file) {
		this.file = file;
	}

	public FileReference getFile() {
		return file;
	}
}
