import type { FileReference, Id, View } from "./common";

export type Side = "left" | "right";

export interface Foot {
	id: Id;
	side: Side;
}

export interface Image {
	id: Id;
	timestamp: string;
}

export interface OverviewImage extends Image {
	view: View;
	photo: FileReference | null;
	footId: Id;
}

export interface CloseUpImage extends Image {
	file: FileReference;
}
