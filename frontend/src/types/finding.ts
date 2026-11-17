import type { FileReference, Id, Point, View } from "./common";
import type { CloseUpImage } from "./foot";

export type FindingState = "active" | "resolved";
export type RegistrationType = "first" | "continued" | "resolved" | "recurred";
export type SymbolCategory = "skin" | "nail" | "other";

export interface Finding {
	id: Id;
	state: FindingState;
	view: View;
	placement: string;
	firstRegistered: string;
	symbolType: SymbolType;
}

export interface FindingRegistration {
	id: Id;
	finding: Finding;
	type: RegistrationType;
	position: Point | null; // Null for a resolved registration, which is not marked on an image.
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
