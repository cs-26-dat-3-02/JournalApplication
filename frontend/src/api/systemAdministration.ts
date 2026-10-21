import type { Id } from "../types/common";
import type {
	Clinic,
	ClinicData,
	PersonData,
	RetentionPeriod,
	SystemAdministrator,
} from "../types/organisation";

export async function createClinic(
	data: ClinicData,
	period: RetentionPeriod,
	adminName: string,
	adminEmail: string,
): Promise<Clinic> {
	throw new Error("Not implemented");
}

export async function editClinic(
	clinicId: Id,
	data: ClinicData,
): Promise<void> {
	throw new Error("Not implemented");
}

export async function deactivateClinic(clinicId: Id): Promise<void> {
	throw new Error("Not implemented");
}

export async function createSystemAdministrator(
	data: PersonData,
): Promise<SystemAdministrator> {
	throw new Error("Not implemented");
}

export async function editSystemAdministrator(
	adminId: Id,
	data: PersonData,
): Promise<void> {
	throw new Error("Not implemented");
}

export async function deactivateSystemAdministrator(
	adminId: Id,
): Promise<void> {
	throw new Error("Not implemented");
}
