import type { Id, ImageFile, Point, View } from "../types/common";
import type { Finding, FindingRegistration } from "../types/finding";
import type { CloseUpImage, Side } from "../types/foot";
import { get, patch, post } from "./http";

export async function getActiveFinding(
	patientId: Id,
	side: Side,
	view: View,
): Promise<Finding[]> {
	// TODO: #26 (annotering step 1+2)
	throw new Error("Not implemented");
}

export async function registerFinding(
	imageId: Id,
	symbolTypeId: Id,
	position: Point,
): Promise<Finding> {
	// TODO: #26 (annotering step 1+2)
	throw new Error("Not implemented");
}

export async function reRegisterFinding(
	findingId: Id,
	imageId: Id,
	position: Point,
): Promise<FindingRegistration> {
	// TODO: #26 (annotering step 1+2)
	throw new Error("Not implemented");
}

export async function describeFinding(
	registrationId: Id,
	placement: string,
	objective: string,
	plan: string,
): Promise<void> {
	return patch<void>(`/finding-registrations/${registrationId}`, {
		placement,
		objective,
		plan,
	});
}

export async function resolveFinding(findingId: Id, noteId: Id): Promise<void> {
	return post<void>(`/findings/${findingId}/resolve`, { noteId });
}

export async function reopenFinding(
	findingId: Id,
	noteId: Id,
	imageId: Id,
	position: Point,
): Promise<FindingRegistration> {
	// TODO: #26 (annotering step 1+2)
	throw new Error("Not implemented");
}

export async function removeFinding(registrationId: Id): Promise<void> {
	// TODO: #26 (annotering step 1+2)
	throw new Error("Not implemented");
}

export async function uploadSubImage(
	registrationId: Id,
	file: ImageFile,
): Promise<CloseUpImage> {
	// TODO: #25 (annotering step3+4+5)
	throw new Error("Nærbilleder kan endnu ikke gemmes.");
}

/**
 * Fetches how a finding has developed.
 *
 * @param findingId - The finding whose registrations are fetched.
 * @returns All registrations of the finding, newest first.
 */
export function getFindingHistory(
	findingId: Id,
): Promise<FindingRegistration[]> {
	return get(`/findings/${findingId}/registrations`);
}
