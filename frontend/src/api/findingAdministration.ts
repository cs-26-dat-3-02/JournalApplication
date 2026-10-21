import type { Id, ImageFile, Point, View } from "../types/common";
import type { Finding, FindingRegistration } from "../types/finding";
import type { CloseUpImage, Side } from "../types/foot";

export async function getActiveFinding(
	patientId: Id,
	side: Side,
	view: View,
): Promise<Finding[]> {
	throw new Error("Not implemented");
}

export async function registerFinding(
	imageId: Id,
	symbolTypeId: Id,
	position: Point,
): Promise<Finding> {
	throw new Error("Not implemented");
}

export async function reRegisterFinding(
	findingId: Id,
	imageId: Id,
	position: Point,
): Promise<FindingRegistration> {
	throw new Error("Not implemented");
}

export async function describeFinding(
	registrationId: Id,
	placement: string,
	objective: string,
	plan: string,
): Promise<void> {
	throw new Error("Not implemented");
}

export async function resolveFinding(findingId: Id, noteId: Id): Promise<void> {
	throw new Error("Not implemented");
}

export async function reopenFinding(
	findingId: Id,
	noteId: Id,
	imageId: Id,
	position: Point,
): Promise<FindingRegistration> {
	throw new Error("Not implemented");
}

export async function removeFinding(registrationId: Id): Promise<void> {
	throw new Error("Not implemented");
}

export async function uploadSubImage(
	registrationId: Id,
	file: ImageFile,
): Promise<CloseUpImage> {
	throw new Error("Not implemented");
}

export async function getFindingHistory(
	findingId: Id,
): Promise<FindingRegistration[]> {
	throw new Error("Not implemented");
}
