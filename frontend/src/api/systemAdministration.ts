import type { Id } from "../types/common";
import type {
	ClinicListItem,
	CreateClinicRequest,
	PersonData,
	SystemAdministrator,
	UpdateClinicRequest,
} from "../types/organisation";
import { get, post, put } from "./http";

/**
 * Gets the clinics for the system administrator's list.
 *
 * @param search - Only clinics whose name matches; empty for all.
 * @returns The clinics.
 */
export function getClinics(search = ""): Promise<ClinicListItem[]> {
	return get(`/system/clinics?search=${encodeURIComponent(search)}`);
}

/**
 * Creates a clinic and its first clinic administrator.
 *
 * @param request - The clinic's data and the administrator's login.
 */
export function createClinic(request: CreateClinicRequest): Promise<void> {
	return post("/system/clinics", request);
}

/**
 * Saves a clinic's name, address, phone and retention period.
 *
 * @param clinicId - The clinic.
 * @param request - The new data.
 */
export function editClinic(
	clinicId: Id,
	request: UpdateClinicRequest,
): Promise<void> {
	return put(`/system/clinics/${clinicId}`, request);
}

/**
 * Deactivates a clinic.
 *
 * @param clinicId - The clinic.
 */
export function deactivateClinic(clinicId: Id): Promise<void> {
	return post(`/system/clinics/${clinicId}/deactivate`, {});
}

/**
 * Creates a new system administrator.
 *
 * @param _data - The administrator's name and contact info.
 * @returns The new administrator.
 * @throws Error always, because it is not implemented yet.
 */
export async function createSystemAdministrator(
	_data: PersonData,
): Promise<SystemAdministrator> {
	throw new Error("Not implemented");
}

/**
 * Saves a system administrator's name and contact info.
 *
 * @param _adminId - The administrator.
 * @param _data - The new data.
 * @throws Error always, because it is not implemented yet.
 */
export async function editSystemAdministrator(
	_adminId: Id,
	_data: PersonData,
): Promise<void> {
	throw new Error("Not implemented");
}

/**
 * Deactivates a system administrator so they can no longer log in.
 *
 * @param _adminId - The administrator.
 * @throws Error always, because it is not implemented yet.
 */
export async function deactivateSystemAdministrator(
	_adminId: Id,
): Promise<void> {
	throw new Error("Not implemented");
}
