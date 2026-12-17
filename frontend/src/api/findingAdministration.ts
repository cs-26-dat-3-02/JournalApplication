import type { Id, ImageFile, Point, View } from "../types/common";
import type {
	Finding,
	FindingRegistration,
	SymbolType,
} from "../types/finding";
import type { CloseUpImage, Side } from "../types/foot";
import { del, get, patch, post } from "./http";

/**
 * Fetches the kinds of findings, with the symbol that marks each on the foot.
 *
 * @returns The kinds of findings.
 */
export async function getSymbolTypes(): Promise<SymbolType[]> {
	return get<SymbolType[]>("/symbol-types");
}

/**
 * Gets the patient's active findings on one picture of a foot.
 *
 * @param patientId - The patient.
 * @param side - Which foot.
 * @param view - Which picture, e.g. the sole.
 * @returns The active findings.
 */
export async function getActiveFinding(
	patientId: Id,
	side: Side,
	view: View,
): Promise<Finding[]> {
	return get<Finding[]>(
		`/patients/${patientId}/findings?side=${encodeURIComponent(side)}&view=${encodeURIComponent(view)}`,
	);
}

/**
 * Creates a new finding where the symbol is placed on the picture.
 *
 * @param imageId - The overview image.
 * @param symbolTypeId - The kind of finding.
 * @param position - Where on the picture, from 0 to 1.
 * @returns The new finding.
 */
export async function registerFinding(
	imageId: Id,
	symbolTypeId: Id,
	position: Point,
): Promise<Finding> {
	return post<Finding>("/findings", {
		overviewImageId: imageId,
		symbolTypeId,
		position,
	});
}

/**
 * Adds a finding from an earlier note to this note, where it is placed on the
 * picture.
 *
 * @param findingId - The finding.
 * @param imageId - The overview image.
 * @param position - Where on the picture, from 0 to 1.
 * @returns The new registration.
 */
export async function reRegisterFinding(
	findingId: Id,
	imageId: Id,
	position: Point,
): Promise<FindingRegistration> {
	return post<FindingRegistration>(`/findings/${findingId}/registrations`, {
		overviewImageId: imageId,
		position,
	});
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
 * @param findingId - The finding.
 * @param noteId - The note.
 * @param imageId - The overview image.
 * @param position - Where on the picture, from 0 to 1.
 * @returns The new registration.
 */
export async function reopenFinding(
	findingId: Id,
	noteId: Id,
	imageId: Id,
	position: Point,
): Promise<FindingRegistration> {
	return post<FindingRegistration>(`/findings/${findingId}/reopen`, {
		noteId,
		overviewImageId: imageId,
		position,
	});
}

/**
 * Removes a finding from the draft note.
 *
 * @param registrationId - The finding's registration in the note.
 */
export async function removeFinding(registrationId: Id): Promise<void> {
	return del(`/finding-registrations/${registrationId}`);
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
