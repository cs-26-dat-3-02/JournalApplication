import {
	type MutableRefObject,
	useCallback,
	useEffect,
	useRef,
	useState,
} from "react";
import { Pressable, ScrollView, View } from "react-native";
import { colors, styles } from "../../../styles";
import {
	describeFinding,
	removeFinding,
	uploadSubImage,
} from "../../api/findingAdministration";
import { fileUrl } from "../../api/http";
import AuthImage from "../../components/AuthImage";
import Icon from "../../components/Icon";
import SymbolIcon from "../../components/SymbolIcon";
import { Text, TextInput } from "../../components/Text";
import { t } from "../../i18n";
import type { View as FootView, ImageFile } from "../../types/common";
import type { FindingRegistration } from "../../types/finding";
import type { Side } from "../../types/foot";
import type { JournalNote } from "../../types/journal";
import type { Patient } from "../../types/organisation";
import { FootCanvas, FootTabs, PageHead, UiIcon } from "./newNoteParts";

interface DescribeFindingsStepScreenProps {
	// Filled with a function that saves unsaved text at once before advancing.
	flushRef?: MutableRefObject<(() => Promise<void>) | null>;
	// The draft being written.
	note: JournalNote;
	patient: Patient;
	// Reloads the note after a change.
	refreshNote: () => Promise<void>;
	// Opens the camera. Returns null if it is cancelled.
	takePhoto: () => Promise<ImageFile | null>;
}

/**
 * Checks if a finding is described, i.e. the objective or treatment plan has text.
 *
 * @param registration - The finding.
 * @returns `true` if it is described.
 */
const isDescribed = (registration: FindingRegistration) =>
	registration.objective !== "" || registration.treatmentPlan !== "";

/**
 * Step 4, "Beskriv fund": write what was found. There are two columns
 *
 * - Left: the four pictures ( the number on a picture is how many findings on it still lack a description ),
 *         the findings on the chosen picture, and the picture itself. A finding is opened by tapping it
 *         in the list or its marker on the picture.
 * - Right: The open finding, with palcement, objective, treatment plan and close-up photos.
 *
 * Only findings marked on a picture are described. The open finding is saved when another is opened,
 * or with "Gem fund".
 **/

export default function DescribeFindingsStepScreen({
	flushRef,
	note,
	patient,
	refreshNote,
	takePhoto,
}: DescribeFindingsStepScreenProps) {
	// Only registrations marked on an image  are described. A resolved finding has nothing.
	const describable = note.registrations.filter(
		(registration) => registration.position && registration.overviewImageId,
	);

	/**
	 * Finds which picture a registration is placed on. Used to start on the right one.
	 *
	 * @param registration - The registration.
	 * @returns The foot and view.
	 */
	function locate(registration: FindingRegistration | undefined) {
		const image = note.overviewImages.find(
			(candidate) => candidate.id === registration?.overviewImageId,
		);
		const foot = patient.feet.find(
			(candidate) => candidate.id === image?.footId,
		);
		return { side: foot?.side ?? "right", view: image?.view ?? "top" };
	}

	// The screen starts with the first finding open, on the picture it is marked on.
	const first = describable[0];
	// Which of the four pictures is shown.
	const [side, setSide] = useState<Side>(locate(first).side);
	const [view, setView] = useState<FootView>(locate(first).view);
	const busy = useRef(false);
	// The finding that is open on the right, and its text.
	const [selectedId, setSelectedId] = useState<number | null>(
		first?.id ?? null,
	);
	const [placement, setPlacement] = useState(first?.finding.placement ?? "");
	const [objective, setObjective] = useState(first?.objective ?? "");
	const [plan, setPlan] = useState(first?.treatmentPlan ?? "");
	const [error, setError] = useState<string | null>(null);
	const [savedAt, setSavedAt] = useState<string | undefined>(
		note.lastSaved ?? undefined,
	);

	// The open registration, found again in the note so it always shows the last latest saved data.
	const selected = describable.find(
		(registration) => registration.id === selectedId,
	);

	// True if something has been typed that is not saved yet.
	const dirty =
		selected !== undefined &&
		(placement !== selected.finding.placement ||
			objective !== selected.objective ||
			plan !== selected.treatmentPlan);

	/**
	 * Finds the note's image for a foot and view.
	 *
	 * @param imageSide - The foot.
	 * @param imageView - The view.
	 * @returns The image, or `undefined`.
	 */
	function imageOf(imageSide: Side, imageView: FootView) {
		const foot = patient.feet.find((candidate) => candidate.side === imageSide);
		return note.overviewImages.find(
			(candidate) =>
				candidate.footId === foot?.id && candidate.view === imageView,
		);
	}

	/**
	 * Lists the findings placed on one picture.
	 *
	 * @param imageSide - The foot.
	 * @param imageView - The view.
	 * @returns The findings on the picture.
	 */
	function onImage(imageSide: Side, imageView: FootView) {
		const imageId = imageOf(imageSide, imageView)?.id;
		return describable.filter(
			(registration) => registration.overviewImageId === imageId,
		);
	}

	// Values for the picture that is shown now.
	const here = onImage(side, view);
	const image = imageOf(side, view);
	const photoUrl = image?.photo ? fileUrl(image.photo) : null;

	/**
	 * Shows the error message on the screen.
	 *
	 * @param failure - The caught error.
	 */
	const fail = useCallback((failure: unknown) => {
		setError(failure instanceof Error ? failure.message : String(failure));
	}, []);

	const latest = useRef({ selected, placement, objective, plan });
	latest.current = { selected, placement, objective, plan };

	const sent = useRef<{
		id: number;
		placement: string;
		objective: string;
		plan: string;
	} | null>(null);
	// The saves wait for each other: autosave, opening another finding and leaving the step can all call save().
	const queue = useRef<Promise<void>>(Promise.resolve());

	/** Saves the open finding, but only if something has changed. */
	async function save(): Promise<void> {
		const run = queue.current.then(async () => {
			const now = latest.current;
			if (!now.selected) {
				return;
			}
			const known =
				sent.current?.id === now.selected.id
					? sent.current
					: {
							id: now.selected.id,
							placement: now.selected.finding.placement,
							objective: now.selected.objective,
							plan: now.selected.treatmentPlan,
						};
			if (
				now.placement === known.placement &&
				now.objective === known.objective &&
				now.plan === known.plan
			) {
				return;
			}
			sent.current = {
				id: now.selected.id,
				placement: now.placement,
				objective: now.objective,
				plan: now.plan,
			};
			try {
				await describeFinding(
					now.selected.id,
					now.placement,
					now.objective,
					now.plan,
				);
			} catch (failure) {
				sent.current = null;
				throw failure;
			}
			await refreshNote();
			setSavedAt(new Date().toISOString());
		});
		queue.current = run.catch(() => undefined);
		return run;
	}

	const saveRef = useRef(save);
	saveRef.current = save;

	if (flushRef) {
		flushRef.current = save;
	}

	useEffect(() => {
		if (!dirty) {
			return;
		}
		const timer = setTimeout(() => {
			const current = latest.current;
			if (
				current.selected?.id === selectedId &&
				current.placement === placement &&
				current.objective === objective &&
				current.plan === plan
			) {
				void saveRef.current().catch(fail);
			}
		}, 1000);
		return () => clearTimeout(timer);
	}, [dirty, fail, objective, placement, plan, selectedId]);

	useEffect(() => {
		return () => {
			saveRef.current().catch(() => undefined);
		};
	}, []);

	/**
	 * Shows a finding in the form without saving anything.
	 *
	 * @param registration - The finding, or `undefined` for none.
	 */
	function show(registration: FindingRegistration | undefined) {
		setSelectedId(registration?.id ?? null);
		setPlacement(registration?.finding.placement ?? "");
		setObjective(registration?.objective ?? "");
		setPlan(registration?.treatmentPlan ?? "");
	}

	/**
	 * Saves the open finding, then opens another one (or none).
	 *
	 * @param registration - The finding, or `undefined` for none.
	 */
	async function open(registration: FindingRegistration | undefined) {
		setError(null);
		try {
			await save();
		} catch (failure) {
			fail(failure);
			return;
		}
		show(registration);
	}

	/**
	 * Switches picture and opens the first finding on it.
	 *
	 * @param imageSide - The foot.
	 * @param imageView - The view.
	 */
	async function selectImage(imageSide: Side, imageView: FootView) {
		setSide(imageSide);
		setView(imageView);
		await open(onImage(imageSide, imageView)[0]);
	}

	/**
	 * Runs a change, reloads the note and updates the save time.
	 *
	 * @param action - The change to run.
	 */
	async function run(action: () => Promise<void>) {
		if (busy.current) {
			return;
		}
		busy.current = true;
		setError(null);
		try {
			await action();
			await refreshNote();
			setSavedAt(new Date().toISOString());
		} catch (failure) {
			fail(failure);
		} finally {
			busy.current = false;
		}
	}

	return (
		<View style={styles.screen}>
			<ScrollView contentContainerStyle={[styles.page, styles.stack]}>
				<PageHead
					note={note}
					title={t("newNote.describeFindings")}
					subtitle={t("newNote.describeIntro")}
					savedAt={savedAt}
				/>

				{/* Shown when nothing has been placed in step 3. */}
				{describable.length === 0 && (
					<View style={styles.notice}>
						<Text style={styles.noticeText}>
							{t("newNote.nothingToDescribe")}
						</Text>
					</View>
				)}

				<View
					style={{
						flexDirection: "row",
						flexWrap: "wrap",
						alignItems: "flex-start",
						gap: 20,
					}}
				>
					{/* Left: the pictures and the findings on them */}
					<View style={[styles.card, { flexGrow: 1, flexBasis: 420 }]}>
						<View style={[styles.cardHead, { alignItems: "flex-start" }]}>
							<FootTabs
								patient={patient}
								note={note}
								side={side}
								view={view}
								onSelect={selectImage}
								badge={(s, v) =>
									onImage(s, v).filter((r) => !isDescribed(r)).length
								}
							/>
							<Text
								style={[
									styles.xs,
									styles.muted,
									{ maxWidth: 160, textAlign: "right" },
								]}
							>
								{t("newNote.remainingDescriptions")}
							</Text>
						</View>
						<View style={[styles.cardBody, { gap: 12 }]}>
							{/* One button for each finding on this picture. A tick means it has been described. */}
							<View style={[styles.row, { gap: 8 }]}>
								<Text style={styles.label}>{t("newNote.findingsInNote")}</Text>
								{here.map((registration) => {
									const on = registration.id === selectedId;
									return (
										<Pressable
											key={registration.id}
											onPress={() => open(registration)}
											accessibilityRole="button"
											accessibilityState={{ selected: on }}
											style={[
												styles.row,
												{
													gap: 8,
													paddingVertical: 8,
													paddingHorizontal: 14,
													borderWidth: 1.5,
													borderColor: on ? colors.borderStrong : "transparent",
													borderRadius: 999,
													backgroundColor: on ? colors.surface : "transparent",
												},
											]}
										>
											<SymbolIcon
												icon={registration.finding.symbolType.icon}
												size={20}
											/>
											<Text style={[styles.text, { fontWeight: "700" }]}>
												{registration.finding.symbolType.name}
											</Text>
											{isDescribed(registration) && (
												<Icon name="check" color={colors.text} size={16} />
											)}
										</Pressable>
									);
								})}
							</View>
							<View
								style={{
									gap: 12,
									paddingVertical: 12,
									backgroundColor: colors.background,
									borderRadius: 16,
								}}
							>
								<Text style={[styles.label, { paddingHorizontal: 12 }]}>
									{t(`side.${side}`)} · {t(`view.${view}`).toLowerCase()}
								</Text>
								{/* The picture. Tapping a marker opens that finding. */}
								<FootCanvas
									side={side}
									view={view}
									photoUrl={photoUrl}
									onPressMarker={(id) =>
										open(
											describable.find(
												(registration) => registration.id === id,
											),
										)
									}
									markers={here.map((registration) => ({
										id: registration.id,
										position: registration.position ?? { x: 0, y: 0 },
										icon: registration.finding.symbolType.icon,
										label: registration.finding.symbolType.name,
										selected: registration.id === selectedId,
									}))}
								/>
								<Text
									style={[
										styles.text,
										styles.small,
										styles.muted,
										{ textAlign: "center" },
									]}
								>
									{t("newNote.openFindingHint")}
								</Text>
							</View>
						</View>
					</View>

					{/* Right: the open finding */}
					{selected && (
						<View
							style={[styles.card, { width: 440, flexGrow: 1, flexBasis: 360 }]}
						>
							<View style={styles.cardHead}>
								<Text style={styles.label}>{t("newNote.selectedFinding")}</Text>
								<Text style={[styles.xs, styles.muted]}>
									{t("newNote.selectedFindingPosition", {
										position: describable.indexOf(selected) + 1,
										count: describable.length,
									})}
								</Text>
							</View>
							<View style={[styles.cardBody, styles.stack]}>
								<View style={[styles.row, { flexWrap: "nowrap", gap: 14 }]}>
									<SymbolIcon
										icon={selected.finding.symbolType.icon}
										size={44}
									/>
									<View style={{ flex: 1 }}>
										<Text style={styles.h2}>
											{selected.finding.symbolType.name}
										</Text>
										<Text style={[styles.text, styles.small, styles.muted]}>
											{placement}
										</Text>
									</View>
								</View>
								<View style={[styles.chip, styles.chipNew]}>
									<Text style={[styles.chipText, styles.chipNewText]}>
										{selected.type === "first"
											? t("newNote.newFindingToday")
											: t(`newNote.registration.${selected.type}`)}
									</Text>
								</View>

								<View style={styles.field}>
									<Text style={styles.fieldLabel}>{t("newNote.location")}</Text>
									<TextInput
										testID="finding-placement"
										value={placement}
										onChangeText={setPlacement}
										placeholderTextColor={colors.textPlaceholder}
										style={styles.input}
									/>
									{placement.trim() === "" && (
										<Text style={styles.fieldHint}>
											{t("newNote.placementRequired")}
										</Text>
									)}
								</View>
								<View style={styles.field}>
									<Text style={styles.fieldLabel}>
										{t("journalField.objective")}
									</Text>
									<TextInput
										testID="finding-objective"
										value={objective}
										onChangeText={setObjective}
										multiline
										placeholderTextColor={colors.textPlaceholder}
										style={[styles.input, styles.textarea]}
									/>
								</View>
								<View style={styles.field}>
									<Text style={styles.fieldLabel}>
										{t("journalField.treatmentPlan")}
									</Text>
									<TextInput
										testID="finding-plan"
										value={plan}
										onChangeText={setPlan}
										multiline
										placeholderTextColor={colors.textPlaceholder}
										style={[styles.input, styles.textarea]}
									/>
								</View>

								<View style={styles.field}>
									<Text style={styles.fieldLabel}>{t("newNote.closeUps")}</Text>
									<View style={styles.row}>
										{selected.closeUps.map((closeUp) => (
											<View
												key={closeUp.id}
												style={{
													width: 84,
													height: 84,
													overflow: "hidden",
													borderWidth: 1,
													borderColor: colors.border,
													borderRadius: 12,
													backgroundColor: colors.surfaceSoft,
												}}
											>
												<AuthImage
													source={{ uri: fileUrl(closeUp.file) }}
													resizeMode="cover"
													style={{ width: "100%", height: "100%" }}
												/>
											</View>
										))}
										<Pressable
											accessibilityRole="button"
											onPress={() =>
												run(async () => {
													const file = await takePhoto();
													if (file) {
														await uploadSubImage(selected.id, file);
													}
												})
											}
											style={{
												width: 84,
												height: 84,
												alignItems: "center",
												justifyContent: "center",
												gap: 4,
												borderWidth: 1.5,
												borderStyle: "dashed",
												borderColor: colors.borderStrong,
												borderRadius: 12,
											}}
										>
											<UiIcon
												name="camera"
												color={colors.textMuted}
												size={20}
											/>
											<Text
												style={[
													styles.xs,
													{
														fontSize: 12,
														fontWeight: "700",
														textAlign: "center",
														color: colors.textMuted,
													},
												]}
											>
												{t("newNote.takeCloseUp")}
											</Text>
										</Pressable>
									</View>
								</View>

								{/* Saved the open finding. */}
								<Pressable
									onPress={() => run(save)}
									accessibilityRole="button"
									style={[
										styles.btn,
										styles.btnPrimary,
										styles.btnBlock,
										styles.btnLg,
									]}
								>
									<Icon name="check" color={colors.textInverse} size={20} />
									<Text
										style={[
											styles.btnText,
											styles.btnPrimaryText,
											styles.btnLgText,
										]}
									>
										{t("newNote.saveFinding")}
									</Text>
								</Pressable>

								{/* Removes the finding from the note, then opens another one if there is any. */}
								<Pressable
									accessibilityRole="button"
									onPress={() =>
										run(async () => {
											await removeFinding(selected.id);
											// The removed finding is not saved, as open() would do; the next one is just shown.
											show(
												describable.find(
													(registration) => registration.id !== selected.id,
												),
											);
										})
									}
									style={[styles.btn, styles.btnGhost, styles.btnBlock]}
								>
									<UiIcon name="trash" color={colors.text} size={20} />
									<Text style={[styles.btnText, styles.btnGhostText]}>
										{t("newNote.removeFinding")}
									</Text>
								</Pressable>
							</View>
						</View>
					)}
				</View>

				{error && (
					<View style={[styles.notice, styles.noticeWarn]}>
						<Text style={styles.noticeText}>{error}</Text>
					</View>
				)}
			</ScrollView>
		</View>
	);
}
