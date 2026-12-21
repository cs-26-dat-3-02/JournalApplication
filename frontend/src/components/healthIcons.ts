import type { IconName } from "../assets/icons";
import type { HealthCategory } from "../types/organisation";

/** The icon of each health category, shared so the patient bar and the health data card match. */
export const healthIcons: Record<HealthCategory, IconName> = {
	allergy: "alert",
	diagnosis: "dna",
	medication: "pill",
};
