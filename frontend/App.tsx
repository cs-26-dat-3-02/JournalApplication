import { useFonts } from "expo-font";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import { Platform, StyleSheet, View } from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { logOut } from "./src/api/accessControl";
import { getClinicOverview } from "./src/api/clinicAdministration";
import { ApiError } from "./src/api/http";
import { createJournalNote } from "./src/api/journalAdministration";
import {
	getPatientOverview,
	registerConsent,
	updatePatientHealthData,
	withdrawConsent,
} from "./src/api/patientAdministration";
import { AuthProvider, useAuth } from "./src/auth/AuthContext";
import { markActivity } from "./src/auth/idleLock";
import AppHeader, {
	type HeaderTab,
	type ProfileMenuItem,
} from "./src/components/AppHeader";
import { LockScreenManager } from "./src/components/LockScreenManager";
import StatusMessage from "./src/components/StatusMessage";
import { fonts } from "./src/components/Text";
import { t, useLanguage } from "./src/i18n";
import ConsentScreen from "./src/screens/consent/ConsentScreen";
import FindingDevelopmentScreen from "./src/screens/journal/FindingDevelopmentScreen";
import JournalScreen, {
	type JournalMode,
} from "./src/screens/journal/JournalScreen";
import LogInScreen from "./src/screens/login/LogInScreen";
import ImagesStepScreen from "./src/screens/newNote/ImagesStepScreen";
import NewNoteStepsContainer from "./src/screens/newNote/NewNoteStepsContainer";
import ReviewStepScreen from "./src/screens/newNote/ReviewStepScreen";
import CreatePatientScreen from "./src/screens/patients/CreatePatientScreen";
import PatientListScreen from "./src/screens/patients/PatientListScreen";
import PatientOverviewScreen from "./src/screens/patients/PatientOverviewScreen";
import ProfileScreen, {
	type ProfileSection,
} from "./src/screens/profile/ProfileScreen";
import SystemAdministrationScreen from "./src/screens/system/SystemAdministrationScreen";
import type { Id, Language } from "./src/types/common";
import type {
	HealthEntryInput,
	PatientData,
	RetentionPeriod,
} from "./src/types/organisation";
import { fullName } from "./src/utils/format";
import { colors } from "./styles";

type Route =
	| { screen: "patients" }
	| { screen: "profile"; section: ProfileSection }
	| { screen: "createPatient" }
	| { screen: "patient"; patientId: Id }
	| {
			screen: "consent";
			patientId: Id;
			patientFirstName: string;
			patientFullName: string;
			clinicName: string;
			retentionYears: RetentionPeriod;
			initialLanguage?: Language;
			masterData?: PatientData;
			healthEntries?: HealthEntryInput[];
	  }
	| {
			screen: "journal";
			patientId: Id;
			mode: JournalMode;
			noteId: Id | null;
	  }
	| {
			screen: "finding";
			patientId: Id;
			findingId: Id;
			fromNoteId: Id | null;
	  }
	| {
			screen: "newNote";
			patientId: Id;
			noteId: Id;
			step: 1 | 2 | 3 | 4 | 5;
	  };

/**
 * Checks if the web address asks for the consent screen on its own
 * (`?screen=consent` or `/consent`).
 *
 * @returns `active` if it does, and the `patientId` from the address, or `null`
 * if it is missing or not valid. Always inactive outside the web.
 */
function getConsentPreviewParams(): {
	active: boolean;
	patientId: number | null;
} {
	if (!__DEV__ || Platform.OS !== "web" || typeof window === "undefined") {
		return { active: false, patientId: null };
	}
	const params = new URLSearchParams(window.location.search);
	const active =
		params.get("screen") === "consent" ||
		window.location.pathname === "/consent";
	const rawId = params.get("patientId");
	const parsedId = rawId ? Number(rawId) : Number.NaN;
	return {
		active,
		patientId: Number.isInteger(parsedId) && parsedId > 0 ? parsedId : null,
	};
}

/** Shows the consent preview if the web address asks for it, otherwise the app. */
export default function App() {
	const preview = getConsentPreviewParams();
	const [previewKey, setPreviewKey] = useState(0);
	const [fontsLoaded, fontError] = useFonts(fonts);

	// Waits for the font, so text does not jump when it arrives. If it fails, the device's font is used.
	if (!fontsLoaded && !fontError) return null;

	if (preview.active) {
		return (
			<ConsentScreen
				key={previewKey}
				patientId={preview.patientId ?? 1}
				patientFirstName="Navn"
				patientFullName="Navn Navnesen"
				clinicName="Kliniknavn"
				retentionYears={5}
				onSubmitConsent={
					preview.patientId
						? undefined
						: async () => {
								// Local UI preview mode when no ?patientId=<id> is given.
							}
				}
				onUnlock={preview.patientId ? undefined : () => true}
				onComplete={() => setPreviewKey((k) => k + 1)}
			/>
		);
	}

	return (
		<SafeAreaProvider>
			<SafeAreaView edges={["top"]} style={safe.top}>
				<SafeAreaView
					edges={["left", "right", "bottom"]}
					style={safe.rest}
					onTouchStart={markActivity}
				>
					<AuthProvider>
						<Screens />
						<LockScreenManager />
						<StatusBar style="auto" />
					</AuthProvider>
				</SafeAreaView>
			</SafeAreaView>
		</SafeAreaProvider>
	);
}

// Keeps the app clear of the status bar, the camera cutout and the gesture bar, since the app
// is drawn under them. The top gets the header's color and the rest the page color.
const safe = StyleSheet.create({
	top: { flex: 1, backgroundColor: colors.surface },
	rest: { flex: 1, backgroundColor: colors.background },
});

/** Temporary navigation until a navigation library is added. */
function Screens() {
	const { me, loading, setMe } = useAuth();
	useLanguage(); // re-renders every screen when the language changes
	const [route, setRoute] = useState<Route>({ screen: "patients" });
	const [clinicName, setClinicName] = useState("Fodklinikken");
	const [retentionYears, setRetentionYears] = useState<RetentionPeriod>(5);
	const [notice, setNotice] = useState<{
		variant: "error" | "info";
		title: string;
		text: string;
	} | null>(null);

	const clinicId: Id = me?.clinicId ?? 1;

	useEffect(() => {
		if (!me || me.clinicId == null) return;
		let cancelled = false;
		getClinicOverview(me.clinicId)
			.then((clinic) => {
				if (cancelled) return;
				setClinicName(clinic.name);
				setRetentionYears(clinic.retentionPeriod);
			})
			.catch(() => {
				// Keep fallback clinic name if overview cannot be fetched.
			});
		return () => {
			cancelled = true;
		};
	}, [me]);

	// Whether the open patient has consented. "Ny notering" in the header is off until then. Read
	// again when the consent screen closes, since consent is given or withdrawn there.
	const openPatientId: Id | null =
		"patientId" in route ? route.patientId : null;
	const onConsentScreen = route.screen === "consent";
	const [consented, setConsented] = useState(false);
	useEffect(() => {
		setConsented(false);
		if (openPatientId == null || onConsentScreen) return;
		let cancelled = false;
		getPatientOverview(openPatientId)
			.then((overview) => {
				if (!cancelled) setConsented(overview.patient.state === "active");
			})
			.catch(() => {
				// Leave the tab off; pressing it would fail without consent anyway.
			});
		return () => {
			cancelled = true;
		};
	}, [openPatientId, onConsentScreen]);

	if (loading) return null;
	if (!me) {
		return (
			<LogInScreen
				onLoginSuccess={(user) => {
					setRoute({ screen: "patients" });
					setNotice(null);
					setMe(user);
				}}
			/>
		);
	}
	if (me.role === "systemAdmin") return <SystemAdministrationScreen />;

	const activePatientId: Id | null =
		"patientId" in route ? route.patientId : null;

	const activeTab: HeaderTab | undefined =
		route.screen === "patient"
			? "patient"
			: route.screen === "journal" || route.screen === "finding"
				? "journal"
				: route.screen === "newNote"
					? "newNote"
					: undefined;

	/**
	 * Creates a new draft note for the patient and opens step 1 of it. Shows an
	 * error if the note cannot be created, e.g. because consent is missing.
	 *
	 * @param patientId - The patient.
	 */
	async function startNewNote(patientId: Id) {
		setNotice(null);
		try {
			const note = await createJournalNote(patientId);
			setRoute({ screen: "newNote", patientId, noteId: note.id, step: 1 });
		} catch (err) {
			setNotice({
				variant: "error",
				title: t("newNote.createError.title"),
				text:
					err instanceof ApiError && err.status === 409
						? t("newNote.createError.consent")
						: t("newNote.createError.retry"),
			});
		}
	}

	/**
	 * Opens the patient page or the journal for the open patient when a header tab is pressed.
	 *
	 * @param tab - The tab that was pressed.
	 */
	function handleTabPress(tab: HeaderTab) {
		if (activePatientId == null) return;
		setNotice(null);
		if (tab === "patient") {
			setRoute({ screen: "patient", patientId: activePatientId });
		} else if (tab === "journal") {
			setRoute({
				screen: "journal",
				patientId: activePatientId,
				mode: "combined",
				noteId: null,
			});
		} else if (tab === "newNote") {
			if (route.screen !== "newNote") {
				void startNewNote(activePatientId);
			}
		}
	}

	/**
	 * Handles navigation from the profile menu.
	 *
	 * @param item - The chosen menu item.
	 */
	function handleMenuSelect(item: ProfileMenuItem) {
		if (item === "logOut") {
			void logOut().finally(() => {
				setMe(null);
				setRoute({ screen: "patients" });
				setNotice(null);
			});
			return;
		}

		if (item === "profile" || item === "preferences") {
			setNotice(null);
			setRoute({
				screen: "profile",
				section: item === "profile" ? "information" : "preferences",
			});
			return;
		}

		setNotice({
			variant: "info",
			title: t("app.unavailable.title"),
			text: t("app.unavailable.body"),
		});
	}

	/**
	 * Goes to another step of the new note. Only steps 1 to 5 are allowed.
	 *
	 * @param step - The step to go to.
	 */
	function handleNewNoteStep(step: number) {
		if (route.screen !== "newNote") return;
		if (step === 1 || step === 2 || step === 3 || step === 4 || step === 5) {
			setNotice(null);
			setRoute({ ...route, step });
		}
	}

	if (route.screen === "consent") {
		return (
			<ConsentScreen
				patientId={route.patientId}
				patientFirstName={route.patientFirstName}
				patientFullName={route.patientFullName}
				clinicName={route.clinicName}
				retentionYears={route.retentionYears}
				initialLanguage={route.initialLanguage}
				patientData={route.masterData}
				onSubmitConsent={async (signature, language, wording) => {
					await registerConsent(
						route.patientId,
						signature,
						language,
						wording,
						route.masterData,
					);
					if (route.healthEntries && route.healthEntries.length > 0) {
						await updatePatientHealthData(route.patientId, route.healthEntries);
					}
				}}
				onDeclineConsent={async () => {
					await withdrawConsent(route.patientId);
				}}
				onComplete={(outcome) => {
					if (outcome === "accepted") {
						setRoute({ screen: "patient", patientId: route.patientId });
					} else {
						setRoute({ screen: "patients" });
					}
				}}
			/>
		);
	}

	const displayFirstName =
		me.firstName || me.email.split("@")[0] || t("general.user");
	const displayLastName = me.lastName || "";

	return (
		<View style={{ flex: 1 }}>
			<AppHeader
				clinicName={clinicName}
				firstName={displayFirstName}
				lastName={displayLastName}
				userRole={me.role}
				activeTab={activeTab}
				onTabPress={handleTabPress}
				disabledTabs={consented ? [] : ["newNote"]}
				onHomePress={() => {
					setNotice(null);
					setRoute({ screen: "patients" });
				}}
				onSettingsPress={() =>
					setNotice({
						variant: "info",
						title: t("app.settings.title"),
						text: t("app.settings.body"),
					})
				}
				onMenuSelect={handleMenuSelect}
			/>

			{notice && (
				<View style={{ paddingHorizontal: 24, paddingTop: 12 }}>
					{notice.variant === "error" ? (
						<StatusMessage
							variant="error"
							title={notice.title}
							text={notice.text}
							onHide={() => setNotice(null)}
						/>
					) : (
						<StatusMessage
							variant="success"
							title={notice.title}
							text={notice.text}
							onHide={() => setNotice(null)}
						/>
					)}
				</View>
			)}

			<View style={{ flex: 1 }}>
				{route.screen === "profile" && (
					<ProfileScreen
						key={route.section}
						initialSection={route.section}
						onBack={() => {
							setNotice(null);
							setRoute({ screen: "patients" });
						}}
					/>
				)}

				{route.screen === "patients" && (
					<PatientListScreen
						clinicId={clinicId}
						clinicName={clinicName}
						onOpenPatient={(patientId) => {
							setNotice(null);
							setRoute({ screen: "patient", patientId });
						}}
						onCreatePatient={() => {
							setNotice(null);
							setRoute({ screen: "createPatient" });
						}}
					/>
				)}

				{route.screen === "createPatient" && (
					<CreatePatientScreen
						clinicId={clinicId}
						clinicName={clinicName}
						retentionYears={retentionYears}
						onClose={() => setRoute({ screen: "patients" })}
						onCreated={(patientId) =>
							setRoute({ screen: "patient", patientId })
						}
						onOpenConsent={(patient, language, masterData, healthEntries) =>
							setRoute({
								screen: "consent",
								patientId: patient.id,
								patientFirstName: patient.firstName,
								patientFullName: fullName(patient),
								clinicName,
								retentionYears,
								initialLanguage: language,
								masterData,
								healthEntries,
							})
						}
					/>
				)}

				{route.screen === "patient" && (
					<PatientOverviewScreen
						key={route.patientId}
						patientId={route.patientId}
						clinicId={clinicId}
						onDeleted={() => setRoute({ screen: "patients" })}
						onNewNote={(patientId) => void startNewNote(patientId)}
						onRequestConsent={(patient, cName, retYears) =>
							setRoute({
								screen: "consent",
								patientId: patient.id,
								patientFirstName: patient.firstName,
								patientFullName: fullName(patient),
								clinicName: cName,
								retentionYears: retYears,
							})
						}
						onOpenFinding={(findingId, fromNoteId) =>
							setRoute({
								screen: "finding",
								patientId: route.patientId,
								findingId,
								fromNoteId,
							})
						}
						onOpenNote={(noteId, state) => {
							if (state === "draft") {
								setRoute({
									screen: "newNote",
									patientId: route.patientId,
									noteId,
									step: 1,
								});
							} else {
								setRoute({
									screen: "journal",
									patientId: route.patientId,
									mode: "notes",
									noteId,
								});
							}
						}}
						onOpenCombined={() =>
							setRoute({
								screen: "journal",
								patientId: route.patientId,
								mode: "combined",
								noteId: null,
							})
						}
					/>
				)}

				{route.screen === "journal" && (
					<JournalScreen
						key={`${route.patientId}-${route.mode}-${route.noteId}`}
						patientId={route.patientId}
						initialMode={route.mode}
						initialNoteId={route.noteId}
						onOpenFinding={(findingId, fromNoteId) =>
							setRoute({
								screen: "finding",
								patientId: route.patientId,
								findingId,
								fromNoteId,
							})
						}
					/>
				)}

				{route.screen === "finding" && (
					<FindingDevelopmentScreen
						patientId={route.patientId}
						findingId={route.findingId}
						onBack={() => {
							if (route.fromNoteId != null) {
								setRoute({
									screen: "journal",
									patientId: route.patientId,
									mode: "notes",
									noteId: route.fromNoteId,
								});
							} else {
								setRoute({ screen: "patient", patientId: route.patientId });
							}
						}}
						onOpenNote={(noteId) =>
							setRoute({
								screen: "journal",
								patientId: route.patientId,
								mode: "notes",
								noteId,
							})
						}
					/>
				)}

				{route.screen === "newNote" && route.step === 1 && (
					<ReviewStepScreen
						patientId={route.patientId}
						noteId={route.noteId}
						onBack={() =>
							setRoute({ screen: "patient", patientId: route.patientId })
						}
						onNext={() => setRoute({ ...route, step: 2 })}
						onStepPress={handleNewNoteStep}
						onOpenNote={(noteId) =>
							setRoute({
								screen: "journal",
								patientId: route.patientId,
								mode: "notes",
								noteId,
							})
						}
					/>
				)}

				{route.screen === "newNote" && route.step === 2 && (
					<ImagesStepScreen
						patientId={route.patientId}
						noteId={route.noteId}
						onBack={() => setRoute({ ...route, step: 1 })}
						onNext={() => handleNewNoteStep(3)}
						onSkip={() => handleNewNoteStep(5)}
						onStepPress={handleNewNoteStep}
					/>
				)}

				{route.screen === "newNote" &&
					(route.step === 3 || route.step === 4 || route.step === 5) && (
						<NewNoteStepsContainer
							patientId={route.patientId}
							noteId={route.noteId}
							step={route.step}
							onStepPress={handleNewNoteStep}
							onBack={() => handleNewNoteStep(route.step - 1)}
							onNext={() => handleNewNoteStep(route.step + 1)}
							onSkipToText={() => handleNewNoteStep(5)}
							onApproved={(approvedNoteId) =>
								setRoute({
									screen: "journal",
									patientId: route.patientId,
									mode: "notes",
									noteId: approvedNoteId,
								})
							}
							onDiscarded={() =>
								setRoute({ screen: "patient", patientId: route.patientId })
							}
							onSavedDraft={() =>
								setRoute({ screen: "patient", patientId: route.patientId })
							}
						/>
					)}
			</View>
		</View>
	);
}
