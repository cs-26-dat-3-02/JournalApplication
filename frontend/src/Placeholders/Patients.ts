import type { Finding, FindingRegistration } from "../types/finding";
import type { JournalNote } from "../types/journal";
import type { Author, Patient, PatientOverview } from "../types/organisation";

export const patientPlaceholder: Patient = {
	// Person
	id: 0,
	firstName: "Max",
	lastName: "Verstappen",
	phone: "+43 662 6582-0", // Red bull HQ Austria
	email: "MaxVerstappen@RedBull.ru",
	address: "Austria, Red Bull HQ",
	dateOfBirth: "30-09-1997",

	// Patient
	state: "active",
	createdDate: "01-11-2026",
	shortDescription: "F1 Driver for RedBull",
	occupation: "F1 driver",
	naturalRemedies: "Spider Lilly",
	other: "Bruger indlægssåler i hverdagssko",
	consentDate: "03-11-2026",
	consentSignature: "awd",
	consentLanguage: "en",
	lastActivity: "2007-12-03",
	healthUpdatedDate: "2007-12-03",
	healthEntries: [
		{
			id: 0,
			category: "allergy",
			name: "Bistik",
			description: "nafylaktisk reaktion. Har adrenalinpen med.",
			important: true,
		},
		{
			id: 1,
			category: "allergy",
			name: "Pollen",
			description: "Høfeber om foråret.",
			important: false,
		},
		{
			id: 2,
			category: "diagnosis",
			name: "Hjertemagnyl 75 mg",
			description: "Blodfortyndende – øget blødning ved beskæring.",
			important: true,
		},
		{
			id: 3,
			category: "medication",
			name: "Diabetes mellitus type 2",
			description:
				"abletbehandlet siden 2015. Nedsat blodcirkulation i fødderne.",
			important: true,
		},
		{
			id: 4,
			category: "medication",
			name: "Metformin 500 mg",
			description: "2 gange dagligt.",
			important: false,
		},
	],
	feet: [],
};

const placeholderAuthor: Author = {
	id: 0,
	firstName: "Anna",
	lastName: "Jensen",
};

const ingrownNail: Finding = {
	id: 0,
	state: "active",
	footId: 1,
	view: "top",
	placement: "Højre storetå · medialt",
	firstRegistered: "2026-11-01",
	symbolType: { id: 0, name: "Nedgroet negl", category: "nail", icon: "null" },
};

const hardSkin: Finding = {
	id: 1,
	state: "active",
	footId: 1,
	view: "sole",
	placement: "Højre hæl",
	firstRegistered: "2026-11-01",
	symbolType: { id: 1, name: "Hård hud", category: "skin", icon: "null" },
};

const fissure: Finding = {
	id: 2,
	state: "active",
	footId: 0,
	view: "sole",
	placement: "Venstre hæl",
	firstRegistered: "2026-11-01",
	symbolType: { id: 2, name: "Revne / fissur", category: "skin", icon: "null" },
};

/**
 * Makes a first registration of a finding for the placeholder notes.
 *
 * @param id - The id of the registration.
 * @param finding - The finding.
 * @param objective - What was seen.
 * @param treatmentPlan - The plan.
 * @returns The registration, placed in the middle of the picture.
 */
const reg = (
	id: number,
	finding: Finding,
	objective: string,
	treatmentPlan: string,
): FindingRegistration => ({
	id,
	finding,
	type: "first",
	position: { x: 0.5, y: 0.5 },
	objective,
	treatmentPlan,
	overviewImageId: null,
	closeUps: [],
});

export const placeholderJournalNotes: JournalNote[] = [
	{
		id: 2,
		state: "draft",
		title: "followUp",
		createdDate: "2026-11-10",
		approvedDate: null,
		lastSaved: "2026-11-10",
		subjective: "Patient experiences occasional discomfort.",
		objective: "Mobility continues to improve.",
		treatmentPlan: "Schedule another follow-up in two weeks.",
		author: placeholderAuthor,
		overviewImages: [],
		registrations: [
			reg(
				2,
				{ ...fissure, state: "resolved" },
				"helet.",
				"Ingen yderligere behandling.",
			),
			reg(
				3,
				ingrownNail,
				"Ingen synlig inflammation, let ømhed lateralt.",
				"Kontrol ved næste konsultation.",
			),
			reg(
				4,
				hardSkin,
				"Hård hud reduceret efter tidligere behandling.",
				"Beskæring af hård hud efter behov.",
			),
			reg(
				5,
				{ ...hardSkin, id: 100 },
				"Hård hud over hælen.",
				"Beskæring af hård hud efter behov.",
			),
			reg(
				6,
				{ ...hardSkin, id: 101 },
				"Hård hud over hælen.",
				"Beskæring af hård hud efter behov.",
			),

			reg(
				7,
				{ ...hardSkin, state: "resolved", id: 102 },
				"Hård hud over hælen.",
				"Beskæring af hård hud efter behov.",
			),
			reg(
				8,
				{ ...hardSkin, state: "resolved", id: 103 },
				"Hård hud over hælen.",
				"Beskæring af hård hud efter behov.",
			),
			reg(
				9,
				{ ...hardSkin, state: "resolved", id: 104 },
				"Hård hud over hælen.",
				"Beskæring af hård hud efter behov.",
			),
		],
		corrections: [],
	},
	{
		id: 1,
		state: "approved",
		title: "followUp",
		createdDate: "2026-11-05",
		approvedDate: "2026-11-05",
		lastSaved: "2026-11-05T14:00:00Z",
		subjective: "Patient reports improvement since last visit.",
		objective: "Improved range of motion.",
		treatmentPlan: "Continue current treatment plan.",
		author: placeholderAuthor,
		overviewImages: [],
		registrations: [
			reg(
				3,
				ingrownNail,
				"Ingen synlig inflammation, let ømhed lateralt.",
				"Kontrol ved næste konsultation.",
			),
			reg(
				4,
				hardSkin,
				"Hård hud reduceret efter tidligere behandling.",
				"Beskæring af hård hud efter behov.",
			),
			reg(
				5,
				{ ...fissure, state: "resolved" },
				"Revnen er helet.",
				"Ingen yderligere behandling.",
			),
		],
		corrections: [],
	},
	{
		id: 0,
		state: "approved",
		title: "firstConsultation",
		createdDate: "2026-11-01",
		approvedDate: null,
		lastSaved: "2026-11-01",
		subjective: "Patient reports recurring back pain.",
		objective: "Patient shows limited mobility.",
		treatmentPlan: "Continue physiotherapy and reassess.",
		author: placeholderAuthor,
		overviewImages: [],
		registrations: [
			reg(
				0,
				ingrownNail,
				"Rødme og ømhed ved nedgroet negl.",
				"Kontrol ved næste konsultation.",
			),
			reg(
				1,
				hardSkin,
				"Hård hud over hælen.",
				"Beskæring af hård hud efter behov.",
			),
			reg(
				2,
				fissure,
				"Revne med let blødning.",
				"Aflastning og fugtgivende creme.",
			),
		],
		corrections: [],
	},
];

export const placeholderJournalNotesNoFindings: JournalNote[] = [
	{
		id: 2,
		state: "draft",
		title: "followUp",
		createdDate: "2026-11-10",
		approvedDate: null,
		lastSaved: "2026-11-10",
		subjective: "Patient experiences occasional discomfort.",
		objective: "Mobility continues to improve.",
		treatmentPlan: "Schedule another follow-up in two weeks.",
		author: placeholderAuthor,
		overviewImages: [],
		registrations: [],
		corrections: [],
	},
	{
		id: 1,
		state: "approved",
		title: "followUp",
		createdDate: "2026-11-05",
		approvedDate: "2026-11-05",
		lastSaved: "2026-11-05T14:00:00Z",
		subjective: "Patient reports improvement since last visit.",
		objective: "Improved range of motion.",
		treatmentPlan: "Continue current treatment plan.",
		author: placeholderAuthor,
		overviewImages: [],
		registrations: [],
		corrections: [],
	},
	{
		id: 0,
		state: "approved",
		title: "firstConsultation",
		createdDate: "2026-11-01",
		approvedDate: null,
		lastSaved: "2026-11-01",
		subjective: "Patient reports recurring back pain.",
		objective: "Patient shows limited mobility.",
		treatmentPlan: "Continue physiotherapy and reassess.",
		author: placeholderAuthor,
		overviewImages: [],
		registrations: [],
		corrections: [],
	},
];

export const patientOverviewPlaceholder: PatientOverview = {
	patient: patientPlaceholder,
	importantEntries: patientPlaceholder.healthEntries,
	activeFindings: [
		{
			id: 0,
			state: "active",
			footId: 1,
			view: "top",
			placement: "somewhere",
			firstRegistered: "2007-12-03",
			symbolType: { id: 0, name: "awd", category: "skin", icon: "wad" },
		},
	],
	consentWording: null,
	journalHistory: placeholderJournalNotes,
};
