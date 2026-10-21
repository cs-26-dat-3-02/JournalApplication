export type Id = number;
export type FileReference = string;
export type Language = "da" | "en" | "de";
export type View = "top" | "sole";
export type JournalField = "subjective" | "objective" | "treatmentPlan";

export interface Point {
	x: number;
	y: number;
}

export interface ImageFile {
	uri: string;
	name: string;
	type: string;
}
