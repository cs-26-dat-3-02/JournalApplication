// The first step of creating a journal note.
// Displays the previous consultation , active findings and health data.
// Allows the practioner to enter the patient's subjective description, which is automaticlly saved to the current draft.

import type React from "react";
import { useCallback, useEffect, useRef, useState } from "react";
import {
	ActivityIndicator,
	Pressable,
	ScrollView,
	Text,
	TextInput,
	View,
} from "react-native";

import { colors, styles } from "../../../styles";
import { editDraftText } from "../../api/journalAdministration";
import { getPatientOverview } from "../../api/patientAdministration";
import FootImage from "../../components/FootImage";
import { t } from "../../i18n";
import type { Finding, FindingRegistration } from "../../types/finding";
import type { Foot, OverviewImage } from "../../types/foot";
import type { HealthEntry, PatientOverview } from "../../types/organisation";
import { formatSavedAt } from "../../utils/format";
import JournalFooter from "./components/JournalFooter";
import JournalStepper from "./components/JournalStepper";

type Props = {
	/**The existing draft journal note being edited */
	noteId: number;
	/**The patient whose consultation history is displayed */
	patientId: number;
	onBack?: () => void;
	onNext?: () => void;
	onSkip?: () => void;
	onStepPress?: (step: number) => void;
	onOpenNote?: (noteId: number) => void;
};

/**
 * Formats a date the Danish way.
 *
 * @param date - The date.
 * @returns The date as text.
 */
function formatDate(date: string) {
	return new Date(date).toLocaleDateString("da-DK");
}

/** Reusable card with a title, content and optional header text. */

function Card({
	title,
	children,
	rightText,
	onRightPress,
}: {
	title: string;
	children: React.ReactNode;
	rightText?: string;
	onRightPress?: () => void;
}) {
	return (
		<View style={styles.card}>
			<View style={styles.cardHead}>
				<Text style={styles.h3}>{title}</Text>

				{rightText &&
					(onRightPress ? (
						<Pressable accessibilityRole="button" onPress={onRightPress}>
							<Text style={styles.linkBtn}>{rightText}</Text>
						</Pressable>
					) : (
						<Text style={styles.linkBtn}>{rightText}</Text>
					))}
			</View>

			<View style={styles.cardBody}>{children}</View>
		</View>
	);
}

/** Displays an overview image with the findings registered during the consultation. */

function FootPhoto({
	image,
	foot,
	registrations,
}: {
	image: OverviewImage;
	foot: Foot;
	registrations: FindingRegistration[];
}) {
	const [width, setWidth] = useState(100);

	const markers = registrations
		.filter((registration) => registration.overviewImageId === image.id)
		.map((registration) => ({
			key: String(registration.id),
			position: registration.position,
			icon: registration.finding.symbolType.icon,
			resolved: registration.type === "resolved",
		}));

	return (
		<View
			style={localStyles.photoItem}
			onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
		>
			<FootImage
				side={foot.side}
				view={image.view}
				photo={image.photo}
				markers={markers}
				width={width}
			/>

			<Text style={[styles.text, styles.h3]}>
				{foot.side === "right" ? t("side.right") : t("side.left")}
			</Text>

			<Text style={[styles.text, styles.small, styles.muted]}>
				{image.view === "top" ? t("view.top") : t("view.sole")}
			</Text>
		</View>
	);
}

/** Displays an active finding with its latest observation and treatment plan. */

function FindingItem({
	finding,
	registration,
}: {
	finding: Finding;
	registration?: FindingRegistration;
}) {
	return (
		<View style={localStyles.finding}>
			<View style={styles.stack}>
				<Text style={styles.h3}>{finding.symbolType.name}</Text>

				<Text style={[styles.text, styles.muted]}>{finding.placement}</Text>

				<Text style={[styles.text, styles.small, styles.muted]}>
					{t("newNote.findingSince", {
						date: formatDate(finding.firstRegistered),
					})}
				</Text>

				<View style={styles.divider} />

				<Text style={styles.text}>
					<Text style={{ fontWeight: "700" }}>{t("newNote.lastFinding")} </Text>
					{registration?.objective || t("newNote.noDescription")}
				</Text>

				<Text style={styles.text}>
					<Text style={{ fontWeight: "700" }}>{t("newNote.plan")} </Text>
					{registration?.treatmentPlan || t("newNote.noPlan")}
				</Text>
			</View>
		</View>
	);
}

/** Displays a health entry and highlights entries marked as important. */

function HealthDataItem({ item }: { item: HealthEntry }) {
	const categoryLabels = {
		allergy: "newNote.allergy",
		diagnosis: "newNote.diagnosis",
		medication: "newNote.medication",
	} as const;

	return (
		<View style={localStyles.healthItem}>
			<Text style={[styles.text, styles.muted]}>
				{t(categoryLabels[item.category])}
			</Text>

			<View style={localStyles.healthText}>
				<Text style={styles.h3}>{item.name}</Text>

				<Text style={[styles.text, styles.muted]}>{item.description}</Text>

				{item.important && (
					<View style={[styles.chip, styles.chipDraft]}>
						<Text style={[styles.chipText, styles.chipDraftText]}>
							{t("newNote.important")}
						</Text>
					</View>
				)}
			</View>
		</View>
	);
}

/** Reviews the patient's consultation history and edits the current draft. */

export default function ReviewStepScreen({
	noteId,
	patientId,
	onBack,
	onNext,
	onSkip,
	onStepPress,
	onOpenNote,
}: Props) {
	const [overview, setOverview] = useState<PatientOverview | null>(null);

	const [patientDescription, setPatientDescription] = useState("");

	const [loading, setLoading] = useState(true);

	const [error, setError] = useState<string | null>(null);

	const [lastSaved, setLastSaved] = useState<string | null>(null);

	const [saving, setSaving] = useState(false);

	const [saveError, setSaveError] = useState<string | null>(null);

	// Keep track of the last successfully saved subjective text.
	const savedText = useRef("");

	// Keep track of the lastest text entered by the user.
	const latestText = useRef("");

	// The save that is running, so only one runs at a time and leaving the step can wait for it.
	const pendingSave = useRef<Promise<boolean> | null>(null);

	// Load the patient overview whenever the patient or journal note changes.

	useEffect(() => {
		let cancelled = false;

		/** Loads the patient and the saved text of the draft. */
		async function loadOverview() {
			try {
				setLoading(true);
				setError(null);
				setOverview(null);
				setSaveError(null);
				setSaving(false);

				const result = await getPatientOverview(patientId);

				// Locate the current journal note in the patient's journal history.
				const currentNote = result.journalHistory.find(
					(note) => note.id === noteId,
				);

				if (!currentNote) {
					throw new Error(t("newNote.noteNotFound"));
				}
				//Only draft journal notes can be edited in this screen.
				if (currentNote.state !== "draft") {
					throw new Error(t("newNote.notADraft"));
				}

				if (cancelled) return;

				// Restore the previously saved subjective text and save timestamp.
				savedText.current = currentNote.subjective ?? "";
				latestText.current = savedText.current;

				setPatientDescription(savedText.current);
				setLastSaved(currentNote.lastSaved ?? null);
				setOverview(result);
			} catch (err) {
				if (!cancelled) {
					setError(
						err instanceof Error ? err.message : t("newNote.patientLoadError"),
					);
				}
			} finally {
				if (!cancelled) {
					setLoading(false);
				}
			}
		}

		loadOverview();

		// Prevent outdated requests from updating state after cleanup.
		return () => {
			cancelled = true;
		};
	}, [patientId, noteId]);

	/**
	 * Saves the text, and keeps saving until the newest text is saved. A save that
	 * is already running is reused.
	 *
	 * @returns `true` if the text is saved, `false` if it failed.
	 */
	const saveLatestText = useCallback((): Promise<boolean> => {
		if (pendingSave.current) return pendingSave.current;
		if (latestText.current === savedText.current) return Promise.resolve(true);

		pendingSave.current = (async () => {
			setSaving(true);
			setSaveError(null);
			try {
				while (latestText.current !== savedText.current) {
					const textToSave = latestText.current;
					await editDraftText(noteId, "subjective", textToSave);
					savedText.current = textToSave;
					setLastSaved(new Date().toISOString());
				}
				return true;
			} catch {
				setSaveError(t("newNote.saveTextError"));
				return false;
			} finally {
				pendingSave.current = null;
				setSaving(false);
			}
		})();
		return pendingSave.current;
	}, [noteId]);

	// Automatically save changes to the subjective text after a short typing pause.
	useEffect(() => {
		if (loading || !overview) return;
		if (patientDescription === savedText.current) return;

		const timeout = setTimeout(() => {
			void saveLatestText();
		}, 800);

		return () => clearTimeout(timeout);
	}, [patientDescription, loading, overview, saveLatestText]);

	// Saves text typed just before the step is left without the buttons below, e.g. from the header.
	useEffect(() => {
		return () => {
			void saveLatestText();
		};
	}, [saveLatestText]);

	/**
	 * Leaves the step once the text is saved, so a quick tap after typing does not
	 * lose it.
	 *
	 * @param go - The function that leaves the step.
	 */
	async function leave(go: () => void) {
		if (await saveLatestText()) go();
	}

	// Loading state

	if (loading) {
		return (
			<View style={localStyles.center}>
				<ActivityIndicator size="large" />
				<Text style={styles.text}>{t("newNote.loadingPatient")}</Text>
			</View>
		);
	}

	// Error state

	if (error || !overview) {
		return (
			<View style={localStyles.center}>
				<Text style={styles.h3}>{t("newNote.patientLoadError")}</Text>

				<Text style={styles.text}>{error}</Text>
			</View>
		);
	}

	// Exclude the current draft and only include approved journal notes.
	const previousNotes = overview.journalHistory.filter(
		(note) => note.id !== noteId && note.state === "approved",
	);

	// Journal history is ordered from newest to oldest.
	const lastConsultation = previousNotes[0];

	/**
	 * Finds the newest registration of a finding in an approved note.
	 *
	 * @param findingId - The finding.
	 * @returns The registration, or `undefined`.
	 */
	function getLatestRegistration(
		findingId: number,
	): FindingRegistration | undefined {
		for (const note of previousNotes) {
			// Search the note's registrations in reverse order without modifying the original array.
			const registration = [...note.registrations]
				.reverse()
				.find((registration) => registration.finding.id === findingId);

			if (registration) {
				return registration;
			}
		}

		return undefined;
	}

	// Sort images consistently: right top, right sole, left top, left sole.
	const sortedImages = [...(lastConsultation?.overviewImages ?? [])].sort(
		(a, b) => {
			/**
			 * Gives the sort order of an image: right top, right sole, left top, left sole.
			 *
			 * @param image - The image.
			 * @returns A number from `0` to `3`.
			 */
			function order(image: OverviewImage) {
				const foot = overview?.patient.feet.find(
					(foot) => foot.id === image.footId,
				);

				const sideOrder = foot?.side === "right" ? 0 : 2;
				const viewOrder = image.view === "top" ? 0 : 1;

				return sideOrder + viewOrder;
			}

			return order(a) - order(b);
		},
	);

	return (
		<View style={{ flex: 1 }}>
			<ScrollView
				style={styles.screen}
				contentContainerStyle={{ paddingBottom: 120 }}
			>
				<View style={styles.page}>
					<JournalStepper
						currentStep={1}
						onStepPress={
							onStepPress
								? (step) => void leave(() => onStepPress(step))
								: undefined
						}
					/>

					<View style={styles.flowhead}>
						<Text style={styles.h1}>{t("newNote.reviewLastVisit")}</Text>

						<View style={styles.draftState}>
							<View style={[styles.chip, styles.chipDraft]}>
								<Text style={[styles.chipText, styles.chipDraftText]}>
									{t("noteState.draft")}
								</Text>
							</View>

							<Text style={styles.draftStateText}>
								{saveError
									? saveError
									: saving
										? t("note.saving")
										: patientDescription !== savedText.current
											? t("newNote.notSaved")
											: lastSaved
												? t("newNote.autosavedAt", {
														date: formatSavedAt(lastSaved),
													})
												: t("newNote.notSaved")}
							</Text>
						</View>
					</View>

					<View style={localStyles.columns}>
						{/* Left column: Previous consultation and subjective patient description */}

						<View style={localStyles.leftColumn}>
							<Card
								title={
									lastConsultation
										? t("newNote.lastVisitDate", {
												date: formatDate(lastConsultation.createdDate),
											})
										: t("newNote.lastVisit")
								}
								rightText={lastConsultation ? t("newNote.openNote") : undefined}
								onRightPress={
									lastConsultation && onOpenNote
										? () => void leave(() => onOpenNote(lastConsultation.id))
										: undefined
								}
							>
								{lastConsultation ? (
									<>
										<View style={localStyles.photos}>
											{sortedImages.map((image) => {
												const foot = overview.patient.feet.find(
													(foot) => foot.id === image.footId,
												);

												if (!foot) return null;

												return (
													<FootPhoto
														key={image.id}
														image={image}
														foot={foot}
														registrations={lastConsultation.registrations}
													/>
												);
											})}
										</View>

										<View style={styles.notice}>
											<Text style={styles.noticeText}>
												<Text style={styles.noticeStrong}>
													{t("newNote.previousPlan")}{" "}
												</Text>

												{lastConsultation.treatmentPlan ||
													t("newNote.noTreatmentPlan")}
											</Text>
										</View>
									</>
								) : (
									<Text style={[styles.text, styles.muted]}>
										{t("newNote.noApprovedVisits")}
									</Text>
								)}
							</Card>

							<Card title={t("journalField.subjective")}>
								<View style={styles.field}>
									<Text style={styles.fieldLabel}>
										{t("newNote.patientDescription")}
									</Text>

									<TextInput
										style={[styles.input, styles.textarea]}
										multiline
										value={patientDescription}
										onChangeText={(text) => {
											latestText.current = text;
											setPatientDescription(text);
										}}
										placeholder={t("newNote.patientDescriptionPlaceholder")}
										placeholderTextColor={colors.textPlaceholder}
									/>

									<Text style={styles.fieldHint}>
										{t("newNote.editDescriptionLater")}
									</Text>
								</View>
							</Card>
						</View>

						{/* Right column: Active findings and patient health information  */}

						<View style={localStyles.rightColumn}>
							<Card title={t("newNote.activeFindings")}>
								{overview.activeFindings.length === 0 ? (
									<Text style={[styles.text, styles.muted]}>
										{t("newNote.noActiveFindings")}
									</Text>
								) : (
									overview.activeFindings.map((finding) => (
										<FindingItem
											key={finding.id}
											finding={finding}
											registration={getLatestRegistration(finding.id)}
										/>
									))
								)}
							</Card>

							<Card title={t("newNote.healthData")}>
								{overview.patient.healthEntries.length === 0 ? (
									<Text style={[styles.text, styles.muted]}>
										{t("newNote.noHealthData")}
									</Text>
								) : (
									overview.patient.healthEntries.map((item) => (
										<HealthDataItem key={item.id} item={item} />
									))
								)}
							</Card>
						</View>
					</View>
				</View>
			</ScrollView>

			<JournalFooter
				backLabel={t("header.tab.patient")}
				skipLabel={onSkip ? t("newNote.skipToText") : undefined}
				nextLabel={t("newNote.continueToImages")}
				onBack={() => void leave(() => onBack?.())}
				onSkip={onSkip ? () => void leave(onSkip) : undefined}
				onNext={() => void leave(() => onNext?.())}
			/>
		</View>
	);
}

const localStyles = {
	center: {
		flex: 1,
		justifyContent: "center" as const,
		alignItems: "center" as const,
		gap: 12,
	},
	photoItem: {
		flex: 1,
		minWidth: 100,
		gap: 4,
	},
	photos: {
		flexDirection: "row" as const,
		flexWrap: "wrap" as const,
		gap: 12,
	},
	columns: {
		flexDirection: "row" as const,
		alignItems: "flex-start" as const,
		gap: 16,
	},
	leftColumn: {
		flex: 1.5,
		gap: 16,
	},
	rightColumn: {
		flex: 1,
		gap: 16,
	},
	finding: {
		padding: 14,
		borderWidth: 1,
		borderColor: colors.border,
		borderRadius: 12,
	},
	healthItem: {
		flexDirection: "row" as const,
		gap: 12,
	},
	healthText: {
		flex: 1,
		gap: 6,
	},
};
