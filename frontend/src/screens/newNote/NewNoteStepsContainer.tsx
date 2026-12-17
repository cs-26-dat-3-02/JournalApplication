import * as ImagePicker from "expo-image-picker";
import { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Platform, View } from "react-native";
import { colors, styles } from "../../../styles";
import { getSymbolTypes } from "../../api/findingAdministration";
import {
	approveJournalNote,
	composeJournalText,
	discardDraft,
	getJournalHistory,
} from "../../api/journalAdministration";
import { getPatientOverview } from "../../api/patientAdministration";
import StatusMessage from "../../components/StatusMessage";
import { Text } from "../../components/Text";
import { t, tn } from "../../i18n";
import type { Id, ImageFile } from "../../types/common";
import type { SymbolType } from "../../types/finding";
import type { JournalNote } from "../../types/journal";
import type { Patient } from "../../types/organisation";
import AnnotationStepScreen from "./AnnotationStepScreen";
import JournalFooter from "./components/JournalFooter";
import JournalStepper from "./components/JournalStepper";
import DescribeFindingsStepScreen from "./DescribeFindingsStepScreen";
import JournalTextStepScreen from "./JournalTextStepScreen";

interface Props {
	patientId: Id;
	noteId: Id;
	step: 3 | 4 | 5;
	onStepPress: (step: number) => void;
	onBack: () => void;
	onNext: () => void;
	onSkipToText: () => void;
	onApproved: (noteId: Id) => void;
	onDiscarded: () => void;
	onSavedDraft: () => void;
}

/**
 * Holds the steps of a new note. It loads the patient, the note and the last
 * approved note, shows the right step, and saves before moving between steps.
 */
export default function NewNoteStepsContainer({
	patientId,
	noteId,
	step,
	onStepPress,
	onBack,
	onNext,
	onSkipToText,
	onApproved,
	onDiscarded,
	onSavedDraft,
}: Props) {
	const [patient, setPatient] = useState<Patient | null>(null);
	const [note, setNote] = useState<JournalNote | null>(null);
	const [previousNote, setPreviousNote] = useState<JournalNote | null>(null);
	const [symbolTypes, setSymbolTypes] = useState<SymbolType[]>([]);
	const [loading, setLoading] = useState(true);
	const [busy, setBusy] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const flushRef = useRef<(() => Promise<void>) | null>(null);

	/** Fetches the notes again and picks out this note and the last approved one. */
	const loadNoteHistory = useCallback(async () => {
		const notes = await getJournalHistory(patientId);
		const current = notes.find((n) => n.id === noteId) ?? null;
		const previous =
			notes.find((n) => n.id !== noteId && n.state === "approved") ?? null;
		setNote(current);
		setPreviousNote(previous);
	}, [patientId, noteId]);

	useEffect(() => {
		let cancelled = false;
		setLoading(true);
		setError(null);
		Promise.all([
			getPatientOverview(patientId),
			getJournalHistory(patientId),
			getSymbolTypes(),
		])
			.then(([overview, notes, symbols]) => {
				if (cancelled) return;
				setPatient(overview.patient);
				setNote(notes.find((n) => n.id === noteId) ?? null);
				setPreviousNote(
					notes.find((n) => n.id !== noteId && n.state === "approved") ?? null,
				);
				setSymbolTypes(symbols);
			})
			.catch((err) => {
				if (!cancelled) {
					setError(err instanceof Error ? err.message : String(err));
				}
			})
			.finally(() => {
				if (!cancelled) setLoading(false);
			});
		return () => {
			cancelled = true;
		};
	}, [patientId, noteId]);

	// Reload the latest draft whenever switching between steps 3, 4 and 5.
	// biome-ignore lint/correctness/useExhaustiveDependencies: step is only the trigger, so the draft is fetched again on every step change.
	useEffect(() => {
		if (!loading) {
			void loadNoteHistory().catch(() => undefined);
		}
	}, [step, loadNoteHistory, loading]);

	/**
	 * Takes a photo with the camera. On web it picks a picture from the computer
	 * instead.
	 *
	 * @returns The photo, or `null` if the user cancelled.
	 */
	const takePhoto = useCallback(async (): Promise<ImageFile | null> => {
		if (Platform.OS !== "web") {
			const permission = await ImagePicker.requestCameraPermissionsAsync();
			if (!permission.granted) {
				throw new Error(t("newNote.cameraPermission"));
			}
		}
		const result =
			Platform.OS === "web"
				? await ImagePicker.launchImageLibraryAsync({
						mediaTypes: ["images"],
						quality: 0.8,
					})
				: await ImagePicker.launchCameraAsync({
						mediaTypes: ["images"],
						quality: 0.8,
					});
		if (result.canceled || !result.assets?.[0]) return null;
		const asset = result.assets[0];
		return {
			uri: asset.uri,
			name: asset.fileName ?? "closeup.jpg",
			type: asset.mimeType ?? "image/jpeg",
		};
	}, []);

	/**
	 * Saves the open step and goes to another step. Going from step 4 to 5 also
	 * builds the journal text from the findings.
	 *
	 * @param targetStep - The step to go to.
	 */
	async function handleStepChange(targetStep: number) {
		if (busy) return;
		setError(null);
		try {
			if ((step === 4 || step === 5) && flushRef.current) {
				await flushRef.current();
			}
			if (step === 4 && targetStep === 5 && note) {
				const composed = await composeJournalText(note.id);
				setNote(composed);
			}
			onStepPress(targetStep);
		} catch (err) {
			setError(err instanceof Error ? err.message : String(err));
		}
	}

	/**
	 * Goes to the next step. Step 4 builds the journal text first, and step 5
	 * approves the note.
	 */
	async function handleNext() {
		if (busy || !note) return;
		setError(null);
		setBusy(true);
		try {
			if (step === 4) {
				if (flushRef.current) await flushRef.current();
				const composed = await composeJournalText(note.id);
				setNote(composed);
				onNext();
			} else if (step === 5) {
				if (flushRef.current) await flushRef.current();
				// The backend refuses the same with 409; saying which findings saves a guess.
				const unplaced = note.registrations.filter(
					(r) => r.finding.placement.trim() === "",
				);
				if (unplaced.length > 0) {
					const names = unplaced
						.map((r) => r.finding.symbolType.name)
						.join(", ");
					setError(t("newNote.missingPlacement", { names }));
					return;
				}
				await approveJournalNote(note.id);
				onApproved(note.id);
			} else {
				onNext();
			}
		} catch (err) {
			setError(err instanceof Error ? err.message : String(err));
		} finally {
			setBusy(false);
		}
	}

	/** Saves the open step and goes one step back. */
	async function handleBack() {
		if (busy) return;
		setError(null);
		try {
			if ((step === 4 || step === 5) && flushRef.current) {
				await flushRef.current();
			}
			onBack();
		} catch (err) {
			setError(err instanceof Error ? err.message : String(err));
		}
	}

	/** Saves the open step and leaves the note as a draft. */
	async function handleSaveDraft() {
		if (busy) return;
		setError(null);
		setBusy(true);
		try {
			if (flushRef.current) await flushRef.current();
			onSavedDraft();
		} catch (err) {
			setError(err instanceof Error ? err.message : String(err));
		} finally {
			setBusy(false);
		}
	}

	/** Deletes the draft note. */
	async function handleDeleteDraft() {
		if (busy || !note) return;
		setError(null);
		setBusy(true);
		try {
			await discardDraft(note.id);
			onDiscarded();
		} catch (err) {
			setError(err instanceof Error ? err.message : String(err));
		} finally {
			setBusy(false);
		}
	}

	if (loading) {
		return (
			<View
				style={[
					styles.screen,
					{ justifyContent: "center", alignItems: "center", gap: 12 },
				]}
			>
				<ActivityIndicator size="large" color={colors.textAccent} />
				<Text style={styles.muted}>{t("newNote.loading")}</Text>
			</View>
		);
	}

	if (!patient || !note) {
		return (
			<View style={[styles.screen, styles.page]}>
				<StatusMessage
					variant="error"
					title={t("newNote.loadError")}
					text={error ?? t("newNote.draftNotFound")}
					onHide={onSavedDraft}
				/>
			</View>
		);
	}

	const findingCount = note.registrations.length;
	const infoText =
		step === 3
			? tn("newNote.marked", findingCount)
			: step === 4
				? tn("newNote.toDescribe", findingCount)
				: undefined;

	return (
		<View style={styles.screen}>
			<JournalStepper
				currentStep={step}
				onStepPress={(target) => void handleStepChange(target)}
			/>

			{error && (
				<View style={{ paddingHorizontal: 24, paddingTop: 12 }}>
					<StatusMessage
						variant="error"
						title={t("newNote.error")}
						text={error}
						onHide={() => setError(null)}
					/>
				</View>
			)}

			<View style={{ flex: 1, paddingBottom: 80 }}>
				{step === 3 && (
					<AnnotationStepScreen
						patient={patient}
						note={note}
						previousNote={previousNote}
						symbolTypes={symbolTypes}
						refreshNote={loadNoteHistory}
					/>
				)}

				{step === 4 && (
					<DescribeFindingsStepScreen
						patient={patient}
						note={note}
						refreshNote={loadNoteHistory}
						takePhoto={takePhoto}
						flushRef={flushRef}
					/>
				)}

				{step === 5 && (
					<JournalTextStepScreen
						key={note.lastSaved ?? String(note.id)}
						patient={patient}
						note={note}
						flushRef={flushRef}
					/>
				)}
			</View>

			<JournalFooter
				backLabel={
					step === 3
						? t("note.images")
						: step === 4
							? t("newNote.annotation")
							: t("newNote.describeFindings")
				}
				infoText={infoText}
				skipLabel={step === 3 ? t("newNote.skipToText") : undefined}
				nextLabel={
					step === 3
						? t("newNote.continueToDescription")
						: step === 4
							? t("newNote.continueToText")
							: t("newNote.approve")
				}
				isFinalStep={step === 5}
				onBack={() => void handleBack()}
				onSkip={step === 3 ? onSkipToText : undefined}
				onNext={() => void handleNext()}
				onSaveDraft={step === 5 ? () => void handleSaveDraft() : undefined}
				onDeleteDraft={step === 5 ? () => void handleDeleteDraft() : undefined}
			/>
		</View>
	);
}
