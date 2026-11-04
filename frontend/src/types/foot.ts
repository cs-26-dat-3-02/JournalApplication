import type { FileReference, Id, View } from "./common";

export type Side = "left" | "right";

/** One of the patient's feet. Findings and overview images belong to a foot. */
export interface Foot {
	id: Id;
	side: Side;
}

export interface Image {
	id: Id;
	/** When it was taken, `YYYY-MM-DDTHH:mm:ss` without time zone. */
	timestamp: string;
}

/** The photo of a whole foot from one view, taken at a consultation */
export interface OverviewImage extends Image {
	view: View;
	photo: FileReference | null;
	footId: Id;
}

export interface CloseUpImage extends Image {
	file: FileReference;
}
