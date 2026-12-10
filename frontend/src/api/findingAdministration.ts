import type { Id, ImageFile, Point, View } from "../types/common";
import type { Finding, FindingRegistration } from "../types/finding";
import type { CloseUpImage, Side } from "../types/foot";
import { get, patch, post } from "./http";

/**
 * Gets the patient's active findings on one picture of a foot.
 *
 * @param _patientId - The patient.
 * @param _side - Which foot.
 * @param _view - Which picture, e.g. the sole.
 * @returns The active findings.
 * @throws Error always, until #26 is implemented.
 */
export async function getActiveFinding(
	_patientId: Id,
	_side: Side,
	_view: View,
): Promise<Finding[]> {
	// TODO: #26 (annotering step 1+2)
	throw new Error("Not implemented");
}

/**
 * Creates a new finding where the symbol is placed on the picture.
 *
 * @param _imageId - The overview image.
 * @param _symbolTypeId - The kind of finding.
 * @param _position - Where on the picture, from 0 to 1.
 * @returns The new finding.
 * @throws Error always, until #26 is implemented.
 */
export async function registerFinding(
	_imageId: Id,
	_symbolTypeId: Id,
	_position: Point,
): Promise<Finding> {
	// TODO: #26 (annotering step 1+2)
	throw new Error("Not implemented");
}

/**
 * Adds a finding from an earlier note to this note, where it is placed on the
 * picture.
 *
 * @param _findingId - The finding.
 * @param _imageId - The overview image.
 * @param _position - Where on the picture, from 0 to 1.
 * @returns The new registration.
 * @throws Error always, until #26 is implemented.
 */
export async function reRegisterFinding(
	_findingId: Id,
	_imageId: Id,
	_position: Point,
): Promise<FindingRegistration> {
	// TODO: #26 (annotering step 1+2)
	throw new Error("Not implemented");
}

/**
 * Saves where a finding is, what was seen and the plan.
 *
 * @param registrationId - The finding's registration in the note.
 * @param placement - Where on the foot, e.g. `Venstre hæl`.
 * @param objective - What was seen.
 * @param plan - The plan.
 */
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

/**
 * Marks a finding as resolved in the note.
 *
 * @param findingId - The finding.
 * @param noteId - The note.
 */
export async function resolveFinding(findingId: Id, noteId: Id): Promise<void> {
	return post<void>(`/findings/${findingId}/resolve`, { noteId });
}

/**
 * Makes a resolved finding active again, where it is placed on the picture.
 *
 * @param _findingId - The finding.
 * @param _noteId - The note.
 * @param _imageId - The overview image.
 * @param _position - Where on the picture, from 0 to 1.
 * @returns The new registration.
 * @throws Error always, until #26 is implemented.
 */
export async function reopenFinding(
	_findingId: Id,
	_noteId: Id,
	_imageId: Id,
	_position: Point,
): Promise<FindingRegistration> {
	// TODO: #26 (annotering step 1+2)
	throw new Error("Not implemented");
}

/**
 * Removes a finding from the draft note.
 *
 * @param _registrationId - The finding's registration in the note.
 * @throws Error always, until #26 is implemented.
 */
export async function removeFinding(_registrationId: Id): Promise<void> {
	// TODO: #26 (annotering step 1+2)
	throw new Error("Not implemented");
}

/**
 * Uploads a close-up photo of a finding.
 *
 * @param _registrationId - The finding's registration in the note.
 * @param _file - The photo.
 * @returns The saved close-up.
 * @throws Error always, until #25 is implemented.
 */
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
