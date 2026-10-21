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
	type: RegistrationType;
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
