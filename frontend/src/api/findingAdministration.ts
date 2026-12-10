import type { Id, ImageFile, Point, View } from "../types/common";
import type { Finding, FindingRegistration } from "../types/finding";
import type { CloseUpImage, Side } from "../types/foot";
import { get, patch, post } from "./http";

export async function getActiveFinding(
	_patientId: Id,
	_side: Side,
	_view: View,
): Promise<Finding[]> {
	// TODO: #26 (annotering step 1+2)
	throw new Error("Not implemented");
}

export async function registerFinding(
	_imageId: Id,
	_symbolTypeId: Id,
	_position: Point,
): Promise<Finding> {
	// TODO: #26 (annotering step 1+2)
	throw new Error("Not implemented");
}

export async function reRegisterFinding(
	_findingId: Id,
	_imageId: Id,
	_position: Point,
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
	_findingId: Id,
	_noteId: Id,
	_imageId: Id,
	_position: Point,
): Promise<FindingRegistration> {
	// TODO: #26 (annotering step 1+2)
	throw new Error("Not implemented");
}

export async function removeFinding(_registrationId: Id): Promise<void> {
	// TODO: #26 (annotering step 1+2)
	throw new Error("Not implemented");
}

export async function uploadSubImage(
	_registrationId: Id,
	_file: ImageFile,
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
