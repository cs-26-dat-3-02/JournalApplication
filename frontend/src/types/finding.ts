import type { FileReference, Id, Point, View } from "./common";
import type { CloseUpImage } from "./foot";

export type FindingState = "active" | "resolved";
export type RegistrationType = "first" | "continued" | "resolved" | "recurred";
export type SymbolCategory = "skin" | "nail" | "other";

export interface Finding {
	id: Id;
	state: FindingState;
	footId: Id;
	view: View;
	/** Where on the foot, as text, e.g. `Højre storetå · medialt`. */
	placement: string;
	/** Date of the first registration, `YYYY-MM-DD`. */
	firstRegistered: string;
	symbolType: SymbolType;
}

/**
 * A finding as recorded at one consultation, with its own position, text and
 * close-ups.
 */
export interface FindingRegistration {
	id: Id;
	finding: Finding;
	type: RegistrationType;
	/** Where the finding is marked on the overview image. 0-1 as a factor of width/height */
	position: Point;
	objective: string;
	treatmentPlan: string;
	overviewImageId: Id | null;
	closeUps: CloseUpImage[];
}

export interface SymbolType {
	id: Id;
	name: string;
	category: SymbolCategory;
	icon: FileReference;
}
