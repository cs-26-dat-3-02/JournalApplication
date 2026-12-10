import type { Id } from "../types/common";
import type {
	ClinicListItem,
	CreateClinicRequest,
	PersonData,
	SystemAdministrator,
	UpdateClinicRequest,
} from "../types/organisation";
import { get, post, put } from "./http";

export function getClinics(search = ""): Promise<ClinicListItem[]> {
	return get(`/system/clinics?search=${encodeURIComponent(search)}`);
}

export function createClinic(request: CreateClinicRequest): Promise<void> {
	return post("/system/clinics", request);
}

export function editClinic(
	clinicId: Id,
	request: UpdateClinicRequest,
): Promise<void> {
	return put(`/system/clinics/${clinicId}`, request);
}

export function deactivateClinic(clinicId: Id): Promise<void> {
	return post(`/system/clinics/${clinicId}/deactivate`, {});
}

export async function createSystemAdministrator(
	_data: PersonData,
): Promise<SystemAdministrator> {
	throw new Error("Not implemented");
}

export async function editSystemAdministrator(
	_adminId: Id,
	_data: PersonData,
): Promise<void> {
	throw new Error("Not implemented");
}

export async function deactivateSystemAdministrator(
	_adminId: Id,
): Promise<void> {
	throw new Error("Not implemented");
}
