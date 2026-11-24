import type { Language } from "../../types/common";

export interface ConsentCopy {
	lockedMode: string;
	largerText: string;
	normalText: string;
	label: string;
	title: string;
	lead: (firstName: string) => string;
	points: (clinicName: string, retentionYears: number) => string[];
	readFullClosed: string;
	readFullOpen: string;
	fullText: (clinicName: string) => string;
	signatureHeading: string;
	signatureHint: string;
	signaturePadLabel: string;
	clearSignature: string;
	signatureRequired: string;
	decline: string;
	accept: string;
	saving: string;
	saveError: string;
	acceptedTitle: (firstName: string) => string;
	acceptedDate: (date: string) => string;
	declinedTitle: string;
	declinedBody: string;
	handbackPrompt: string;
	unlockLabel: string;
	unlockPlaceholder: string;
	unlockButton: string;
	unlocking: string;
	unlockError: string;
	unlockEmptyError: string;
}

export const consentLanguages: { code: Language; label: string }[] = [
	{ code: "da", label: "DA" },
	{ code: "en", label: "EN" },
	{ code: "de", label: "DE" },
];

export const consentTexts: Record<Language, ConsentCopy> = {
	da: {
		lockedMode: "Låst tilstand",
		largerText: "Aa Større tekst",
		normalText: "Aa Normal tekst",
		label: "Samtykke",
		title: "Må vi gemme dine oplysninger?",
		lead: (firstName) =>
			`Hej ${firstName}. Før din behandling skal vi have dit samtykke til at gemme oplysninger om dig og dine fødder.`,
		points: (clinicName, retentionYears) => [
			"Vi gemmer dine kontaktoplysninger, helbredsoplysninger, notater og billeder af dine fødder.",
			`Kun fodplejerne i ${clinicName} kan se dine oplysninger.`,
			`Oplysningerne slettes automatisk ${retentionYears} år efter dit sidste besøg.`,
			"Du kan altid trække dit samtykke tilbage. Så sletter vi alt.",
		],
		readFullClosed: "Læs hele samtykketeksten",
		readFullOpen: "Skjul hele samtykketeksten",
		fullText: (clinicName) =>
			`${clinicName} er dataansvarlig. Oplysningerne bruges kun til at dokumentere din behandling og opbevares sikkert og adgangsbeskyttet. Du har ret til at få indsigt i de oplysninger, vi har om dig, og til at få dem udleveret. Hvis du trækker dit samtykke tilbage, slettes din journal, dine billeder og dine oplysninger permanent.`,
		signatureHeading: "Din underskrift",
		signatureHint: "Skriv med fingeren",
		signaturePadLabel: "Underskriftsfelt – skriv din underskrift med fingeren",
		clearSignature: "Skriv igen",
		signatureRequired: "Skriv venligst din underskrift i feltet ovenfor.",
		decline: "Nej tak",
		accept: "Ja, jeg giver samtykke",
		saving: "Gemmer samtykke…",
		saveError: "Samtykket kunne ikke gemmes. Prøv igen.",
		acceptedTitle: (firstName) => `Tak, ${firstName}`,
		acceptedDate: (date) => `Dit samtykke er registreret ${date}.`,
		declinedTitle: "Du har valgt ikke at give samtykke",
		declinedBody: "Det er helt i orden. Dine oplysninger bliver slettet.",
		handbackPrompt: "Giv nu tabletten tilbage til din fodplejer.",
		unlockLabel: "Fodplejer: lås op med din adgangskode",
		unlockPlaceholder: "Indtast adgangskode",
		unlockButton: "Lås op",
		unlocking: "Låser op…",
		unlockError: "Forkert adgangskode. Prøv igen.",
		unlockEmptyError: "Indtast din adgangskode for at låse op.",
	},
	en: {
		lockedMode: "Locked mode",
		largerText: "Aa Larger text",
		normalText: "Aa Normal text",
		label: "Consent",
		title: "May we store your information?",
		lead: (firstName) =>
			`Hi ${firstName}. Before your treatment, we need your consent to store information about you and your feet.`,
		points: (clinicName, retentionYears) => [
			"We store your contact details, health information, consultation notes and photos of your feet.",
			`Only the foot care practitioners at ${clinicName} can see your information.`,
			`Your information is automatically deleted ${retentionYears} years after your last visit.`,
			"You can withdraw your consent at any time. If you do, we delete everything.",
		],
		readFullClosed: "Read the full consent text",
		readFullOpen: "Hide the full consent text",
		fullText: (clinicName) =>
			`${clinicName} is the data controller. Your information is used solely to document your treatment and is stored securely with restricted access. You have the right to access and receive a copy of the information we hold about you. If you withdraw your consent, your journal, photos and personal information will be permanently deleted.`,
		signatureHeading: "Your signature",
		signatureHint: "Sign with your finger",
		signaturePadLabel: "Signature pad – draw your signature with your finger",
		clearSignature: "Sign again",
		signatureRequired: "Please sign in the box above before continuing.",
		decline: "No thanks",
		accept: "Yes, I give my consent",
		saving: "Saving consent…",
		saveError: "Could not save your consent. Please try again.",
		acceptedTitle: (firstName) => `Thank you, ${firstName}`,
		acceptedDate: (date) => `Your consent was registered on ${date}.`,
		declinedTitle: "You have chosen not to give consent",
		declinedBody: "That is completely fine. Your information will be deleted.",
		handbackPrompt:
			"Please hand the tablet back to your foot care practitioner.",
		unlockLabel: "Practitioner: unlock with your password",
		unlockPlaceholder: "Enter password",
		unlockButton: "Unlock",
		unlocking: "Unlocking…",
		unlockError: "Incorrect password. Please try again.",
		unlockEmptyError: "Enter your password to unlock.",
	},
	de: {
		lockedMode: "Gesperrter Modus",
		largerText: "Aa Größerer Text",
		normalText: "Aa Normaler Text",
		label: "Einwilligung",
		title: "Dürfen wir Ihre Daten speichern?",
		lead: (firstName) =>
			`Hallo ${firstName}. Vor Ihrer Behandlung benötigen wir Ihre Einwilligung zur Speicherung von Angaben zu Ihnen und Ihren Füßen.`,
		points: (clinicName, retentionYears) => [
			"Wir speichern Ihre Kontaktdaten, Gesundheitsangaben, Notizen und Fotos Ihrer Füße.",
			`Nur die Fußpflegekräfte bei ${clinicName} können Ihre Daten einsehen.`,
			`Die Daten werden ${retentionYears} Jahre nach Ihrem letzten Besuch automatisch gelöscht.`,
			"Sie können Ihre Einwilligung jederzeit widerrufen. Dann löschen wir alle Daten.",
		],
		readFullClosed: "Vollständigen Einwilligungstext lesen",
		readFullOpen: "Vollständigen Einwilligungstext ausblenden",
		fullText: (clinicName) =>
			`${clinicName} ist Verantwortlicher für die Datenverarbeitung. Die Daten werden ausschließlich zur Dokumentation Ihrer Behandlung verwendet und sicher sowie zugriffsgeschützt gespeichert. Sie haben das Recht auf Auskunft und Herausgabe der über Sie gespeicherten Daten. Wenn Sie Ihre Einwilligung widerrufen, werden Ihre Akte, Ihre Bilder und Ihre Daten dauerhaft gelöscht.`,
		signatureHeading: "Ihre Unterschrift",
		signatureHint: "Mit dem Finger unterschreiben",
		signaturePadLabel:
			"Unterschriftsfeld – zeichnen Sie Ihre Unterschrift mit dem Finger",
		clearSignature: "Neu unterschreiben",
		signatureRequired:
			"Bitte unterschreiben Sie im Feld oben, bevor Sie fortfahren.",
		decline: "Nein danke",
		accept: "Ja, ich stimme zu",
		saving: "Einwilligung wird gespeichert…",
		saveError:
			"Die Einwilligung konnte nicht gespeichert werden. Bitte versuchen Sie es erneut.",
		acceptedTitle: (firstName) => `Danke, ${firstName}`,
		acceptedDate: (date) => `Ihre Einwilligung wurde am ${date} registriert.`,
		declinedTitle: "Sie haben sich gegen die Einwilligung entschieden",
		declinedBody: "Das ist völlig in Ordnung. Ihre Daten werden gelöscht.",
		handbackPrompt:
			"Bitte geben Sie das Tablet nun an Ihre Fußpflegekraft zurück.",
		unlockLabel: "Fußpflegekraft: Mit Passwort entsperren",
		unlockPlaceholder: "Passwort eingeben",
		unlockButton: "Entsperren",
		unlocking: "Wird entsperrt…",
		unlockError: "Falsches Passwort. Bitte versuchen Sie es erneut.",
		unlockEmptyError: "Geben Sie Ihr Passwort zum Entsperren ein.",
	},
};
