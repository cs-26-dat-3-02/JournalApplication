import type { Id, ImageFile, Point, View } from "../types/common";
import type { Finding, FindingRegistration, SymbolType } from "../types/finding";
import type { CloseUpImage, Side } from "../types/foot";
import { del, get, patch, post, postForm } from "./http";

export async function getSymbolTypes(): Promise<SymbolType[]> {
	return get<SymbolType[]>("/symbol-types");
}

export async function getActiveFinding(
	patientId: Id,
	side: Side,
	view: View,
): Promise<Finding[]> {
	return get<Finding[]>(
		`/patients/${patientId}/findings?side=${encodeURIComponent(side)}&view=${encodeURIComponent(view)}`,
	);
}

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
	return post<FindingRegistration>(`/findings/${findingId}/reopen`, {
		noteId,
		overviewImageId: imageId,
		position,
	});
}

export async function removeFinding(registrationId: Id): Promise<void> {
	return del(`/finding-registrations/${registrationId}`);
}

export async function uploadSubImage(
	registrationId: Id,
	file: ImageFile,
): Promise<CloseUpImage> {
	return postForm<CloseUpImage>(
		`/finding-registrations/${registrationId}/close-ups`,
		{ file },
	);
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
