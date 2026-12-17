import {
	type ComponentRef,
	type ReactNode,
	useCallback,
	useEffect,
	useRef,
	useState,
} from "react";
import { PanResponder, Pressable, ScrollView, View } from "react-native";
import { colors, shadows, styles } from "../../../styles";
import {
	getActiveFinding,
	registerFinding,
	removeFinding,
	reRegisterFinding,
	resolveFinding,
} from "../../api/findingAdministration";
import { fileUrl } from "../../api/http";
import { uploadPrimaryImage } from "../../api/journalAdministration";
import Icon from "../../components/Icon";
import SymbolIcon from "../../components/SymbolIcon";
import { Text, TextInput } from "../../components/Text";
import { type TextKey, t } from "../../i18n";
import type { View as FootView, Point } from "../../types/common";
import type { Finding, SymbolCategory, SymbolType } from "../../types/finding";
import type { Side } from "../../types/foot";
import type { JournalNote } from "../../types/journal";
import type { Patient } from "../../types/organisation";
import { formatDate } from "../../utils/format";
import {
	FootCanvas,
	FootTabs,
	PageHead,
	sides,
	UiIcon,
	views,
} from "./newNoteParts";

/* What the practitioner is about to place: a new symbol, or a new finding from a previous consultation */
type Item =
	| { kind: "symbol"; symbol: SymbolType }
	| { kind: "finding"; finding: Finding };

interface AnnotationStepScreenProps {
	patient: Patient;
	/* The draft being written. */
	note: JournalNote;
	/* The last approved note of the patient, or null at the first consultation. */
	previousNote: JournalNote | null;
	symbolTypes: SymbolType[];
	/* Reloads the note after a change. */
	refreshNote: () => Promise<void>;
}

/* A position and size in window coordinates. Measured when a drag starts, to see where it is dropped. */
interface Rectangle {
	x: number;
	y: number;
	width: number;
	height: number;
}

/* The headings of the symbol groups. */
const categoryNames: Record<SymbolCategory, TextKey> = {
	skin: "newNote.skin",
	nail: "newNote.nails",
	other: "newNote.otherSymbols",
};

/* Both kinds of item (a new symbol, a finding from an ealier note), are shown and named the same way. */
/**
 * Gets the icon of a new symbol or an old finding.
 *
 * @param item - The symbol or finding.
 * @returns The icon.
 */
function iconOf(item: Item): string {
	return item.kind === "symbol"
		? item.symbol.icon
		: item.finding.symbolType.icon;
}

/**
 * Gets the name of a new symbol or an old finding.
 *
 * @param item - The symbol or finding.
 * @returns The name.
 */
function nameOf(item: Item): string {
	return item.kind === "symbol"
		? item.symbol.name
		: item.finding.symbolType.name;
}

/** Something that can be dragged onto an image. Dragging starts with the finger moving sideways.
    A plain tap is left to the child, the the page can still scroll, 
	and the item can also be placed by tapping. This is used as a alternative to react-native-gesture-handler 
	and react-native-reanimated, to avoid extra plugins. **/
function DragSource({
	onStart,
	onMove,
	onEnd,
	children,
}: {
	onStart: () => void;
	onMove: (x: number, y: number) => void;
	onEnd: (x: number, y: number) => void;
	children: ReactNode;
}) {
	// The handlers are kept in a ref, because the PanResponder is only created once
	// and must always call the newest versions.
	const handlers = useRef({ onStart, onMove, onEnd });
	handlers.current = { onStart, onMove, onEnd };
	const pan = useRef(
		PanResponder.create({
			// Takes over only for a clear sideways movement, so a tap and vertical scroll still work.
			onMoveShouldSetPanResponderCapture: (_, gesture) =>
				Math.abs(gesture.dx) > 8 && Math.abs(gesture.dx) > Math.abs(gesture.dy),
			// Once dragging has started, nothing else (e.g. ScrollView) may take the gesture.
			onPanResponderTerminationRequest: () => false,
			// The drag starts.
			onPanResponderGrant: () => handlers.current.onStart(),
			// The finger position in window coordinates, used to move the symbol that follows the finger.
			onPanResponderMove: (_, gesture) =>
				handlers.current.onMove(gesture.moveX, gesture.moveY),
			// The finger is lifted, and the item is dropped where the finger is.
			onPanResponderRelease: (_, gesture) =>
				handlers.current.onEnd(gesture.moveX, gesture.moveY),
			// The system cancelled the gesture. Ending outside the picture means nothing is placed.
			onPanResponderTerminate: () => handlers.current.onEnd(-1, 1),
		}),
	).current;
	return <View {...pan.panHandlers}>{children}</View>;
}

/**
 * Step 3, "Placér fund": mark findings on the image of a foot.
 *
 * - Left: findings from ealier notes that are missing on this picture ("Mangler her": place them again
 * 		   or mark them as resolved), and all the symbols grouped as skin, nails and other, with a search.
 * - Middle: The picture. The FCP can choose between four pictures (right and left, top and sole), which are
 * 			 chosen at the top. A symbol or a finding is dragged onto the picture (or tapped). The position
 *           is saved in fractions (0-1). A drawing is used, unless there is a picture of the patient's feet.
 * - Right: At a follow up, the last consultation for the same picture and the findings elsewhere on feet.
 * 			At the first consultation, a small guide is shown. Below shows what has been placed today, where
 *          each can be removed.
 *
 * Nothing is saved by a button. Every change is sent to the backend at once, then the note is reloaded.
 **/

export default function AnnotationStepScreen({
	patient,
	note,
	previousNote,
	symbolTypes,
	refreshNote,
}: AnnotationStepScreenProps) {
	// Which of the four pictures is shown.
	const [side, setSide] = useState<Side>("right");
	const [view, setView] = useState<FootView>("top");
	// The item chosen by tapping.
	const [armed, setArmed] = useState<Item | null>(null);
	// True while a request is running, so a second tap cannot send the same thing twice.
	const busy = useRef(false);
	// The item being dragged and where the finger is.
	const [dragging, setDragging] = useState<{
		item: Item;
		x: number;
		y: number;
	} | null>(null);
	// The text in the symbol search.
	const [search, setSearched] = useState("");
	// The active findings of the patient.
	const [active, setActive] = useState<Record<string, Finding[]>>({});
	// When the draft was last saved.
	const [savedAt, setSavedAt] = useState<string | undefined>(
		note.lastSaved ?? undefined,
	);
	// The message of the last failed call.
	const [error, setError] = useState<string | null>(null);
	// Used to drag. rootOrigin is the top left corner of the screen,
	// and canvasRect is the picture in window coordinates.
	const rootRef = useRef<ComponentRef<typeof View>>(null);
	const canvasRef = useRef<ComponentRef<typeof View>>(null);
	const rootOrigin = useRef({ x: 0, y: 0 });
	const canvasRect = useRef<Rectangle | null>(null);

	/**
	 * Finds the note's image for a foot and view. It only exists once something is placed on it.
	 *
	 * @param imageNote - The note.
	 * @param imageSide - The foot.
	 * @param imageView - The view.
	 * @returns The image, or `undefined`.
	 */
	function imageOf(
		imageNote: JournalNote,
		imageSide: Side,
		imageView: FootView,
	) {
		const imageFoot = patient.feet.find((foot) => foot.side === imageSide);
		return imageNote.overviewImages.find(
			(candidate) =>
				candidate.footId === imageFoot?.id && candidate.view === imageView,
		);
	}

	/**
	 * Lists the registrations placed on one picture. Resolved ones have no position.
	 *
	 * @param imageNote - The note.
	 * @param imageSide - The foot.
	 * @param imageView - The view.
	 * @returns The registrations on the picture.
	 */
	function markedOn(
		imageNote: JournalNote,
		imageSide: Side,
		imageView: FootView,
	) {
		const imageId = imageOf(imageNote, imageSide, imageView)?.id;
		return imageNote.registrations.filter(
			(registration) =>
				registration.position && registration.overviewImageId === imageId,
		);
	}

	// Values for the picture that is shown now.
	const foot = patient.feet.find((candidate) => candidate.side === side);
	const image = imageOf(note, side, view);
	const photoUrl = image?.photo ? fileUrl(image.photo) : null;
	const onThisImage = markedOn(note, side, view);
	/**
	 * Checks if a finding is already placed in this note, so it is not shown under "Mangler her".
	 *
	 * @param finding - The finding.
	 * @returns `true` if it is placed.
	 */
	const isRegistered = (finding: Finding) =>
		note.registrations.some(
			(registration) => registration.finding.id === finding.id,
		);
	const missingHere = (active[`${side}-${view}`] ?? []).filter(
		(finding) => !isRegistered(finding),
	);
	// Active findings on the other three pictures, shown under "Andre steder på fødderne".
	const elsewhere = sides.flatMap((otherSide) =>
		views
			.filter((otherView) => otherSide !== side || otherView !== view)
			.flatMap((otherView) =>
				(active[`${otherSide}-${otherView}`] ?? []).map((finding) => ({
					finding,
					side: otherSide,
					view: otherView,
				})),
			),
	);
	// The same picture in the last approved note, with its markers shown under "Sidste konsultation".
	const previousImage = previousNote
		? imageOf(previousNote, side, view)
		: undefined;
	const previousMarks = previousNote ? markedOn(previousNote, side, view) : [];
	const query = search.trim().toLowerCase();

	/** Fetches the patient's active findings for all four pictures at once. */
	const loadActive = useCallback(async () => {
		const entries = await Promise.all(
			sides.flatMap((side) =>
				views.map(
					async (view) =>
						[
							`${side}-${view}`,
							await getActiveFinding(patient.id, side, view),
						] as const,
				),
			),
		);
		setActive(Object.fromEntries(entries));
	}, [patient.id]);

	/**
	 * Shows the error message on the screen.
	 *
	 * @param failure - The caught error.
	 */
	const fail = useCallback((failure: unknown) => {
		setError(failure instanceof Error ? failure.message : String(failure));
	}, []);

	useEffect(() => {
		void loadActive().catch(fail);
	}, [fail, loadActive]);

	/**
	 * Places an item on the picture. A new symbol becomes a new finding; an old finding is registered again.
	 *
	 * @param item - The symbol or finding.
	 * @param position - Where on the picture, as fractions (0-1).
	 */
	async function place(item: Item, position: Point) {
		if (!foot || busy.current) {
			return;
		}
		busy.current = true;
		setError(null);
		// Cleared at once, given back below if the placement fails, so it can be tried again.
		setArmed(null);
		try {
			const target =
				image ?? (await uploadPrimaryImage(note.id, foot.id, view, null));
			if (item.kind === "symbol") {
				await registerFinding(target.id, item.symbol.id, position);
			} else {
				await reRegisterFinding(item.finding.id, target.id, position);
			}
			await refreshNote();
			void loadActive().catch(fail);
			setSavedAt(new Date().toISOString());
		} catch (failure) {
			setArmed(item);
			fail(failure);
		} finally {
			busy.current = false;
		}
	}

	/**
	 * Runs a change (resolve or remove a finding), reloads the note and updates the save time.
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
			void loadActive().catch(fail);
			setSavedAt(new Date().toISOString());
		} catch (failure) {
			fail(failure);
		} finally {
			busy.current = false;
		}
	}

	/**
	 * Starts a drag and measures where the screen and the picture are.
	 *
	 * @param item - The dragged item.
	 */
	function startDrag(item: Item) {
		setArmed(item);
		rootRef.current?.measureInWindow((x, y) => {
			rootOrigin.current = { x, y };
		});
		canvasRef.current?.measureInWindow((x, y, width, height) => {
			canvasRect.current = { x, y, width, height };
		});
	}

	/**
	 * Moves the symbol that follows the finger.
	 *
	 * @param item - The dragged item.
	 * @param x - The finger's x on the screen.
	 * @param y - The finger's y on the screen.
	 */
	function moveDrag(item: Item, x: number, y: number) {
		setDragging({ item, x, y });
	}

	/**
	 * Ends a drag. Places the item if it was dropped on the picture, otherwise does nothing.
	 *
	 * @param item - The dragged item.
	 * @param x - Where the finger was lifted.
	 * @param y - Where the finger was lifted.
	 */
	function endDrag(item: Item, x: number, y: number) {
		setDragging(null);
		const rect = canvasRect.current;
		if (
			rect &&
			x >= rect.x &&
			x <= rect.x + rect.width &&
			y >= rect.y &&
			y <= rect.y + rect.height
		) {
			place(item, {
				x: (x - rect.x) / rect.width,
				y: (y - rect.y) / rect.height,
			});
		} else {
			// Dropped outside the picture: nothing is placed and nothing stays elected.
			setArmed(null);
		}
	}

	/**
	 * Switches to another picture. Used by the picture tabs and by "Andre steder på fødderne".
	 *
	 * @param imageSide - The foot.
	 * @param imageView - The view.
	 */
	function selectImage(imageSide: Side, imageView: FootView) {
		setArmed(null);
		setSide(imageSide);
		setView(imageView);
	}

	// The help text under the picture, which changes with what the user is doing.
	const hint = armed
		? t("newNote.placeOnImage", { name: nameOf(armed) })
		: missingHere.length > 0
			? t("newNote.dragMissing")
			: t("newNote.dragSymbol");

	return (
		<View ref={rootRef} style={styles.screen}>
			<ScrollView contentContainerStyle={[styles.page, styles.stack]}>
				<PageHead
					note={note}
					title={
						note.title === "followUp"
							? t("newNote.placeFollowUp")
							: t("newNote.placeFindings")
					}
					subtitle={t("newNote.placementIntro")}
					savedAt={savedAt}
				/>

				<View
					style={{
						flexDirection: "row",
						flexWrap: "wrap",
						alignItems: "flex-start",
						gap: 20,
					}}
				>
					{/* Left: the symbols */}
					<View style={[styles.card, { width: 300 }]}>
						<View style={styles.cardHead}>
							<Text style={styles.h3}>{t("newNote.symbols")}</Text>
						</View>
						{/* Findings from the last consultation, that are not yet placed on this picture.*/}
						{/* They are dragged onto the picture again, or marked as resolved. */}
						<View style={[styles.cardBody, styles.stack]}>
							{missingHere.length > 0 && (
								<View
									style={{
										gap: 10,
										padding: 14,
										borderWidth: 1.5,
										borderStyle: "dashed",
										borderColor: colors.accent,
										borderRadius: 14,
										backgroundColor: colors.accentSoft,
									}}
								>
									<Text style={[styles.label, { color: colors.textAccent }]}>
										{t("newNote.missingHere", { count: missingHere.length })}
									</Text>
									<Text style={[styles.xs, styles.muted]}>
										{t("newNote.dragOntoImage")}
									</Text>
									{missingHere.map((finding) => {
										const item: Item = { kind: "finding", finding };
										return (
											<View key={finding.id} style={{ gap: 6 }}>
												<DragSource
													onStart={() => startDrag(item)}
													onMove={(x, y) => moveDrag(item, x, y)}
													onEnd={(x, y) => endDrag(item, x, y)}
												>
													<Pressable
														onPress={() => setArmed(item)}
														accessibilityRole="button"
														style={[
															styles.row,
															{
																flexWrap: "nowrap",
																gap: 8,
																padding: 10,
																borderRadius: 12,
																backgroundColor: colors.surface,
															},
														]}
													>
														<UiIcon
															name="grip"
															color={colors.textPlaceholder}
															size={18}
														/>
														<SymbolIcon
															icon={finding.symbolType.icon}
															size={26}
														/>
														<View style={{ flex: 1 }}>
															<Text
																selectable={false}
																style={[styles.text, { fontWeight: "700" }]}
															>
																{finding.symbolType.name}
															</Text>
															<Text
																selectable={false}
																style={[styles.xs, styles.muted]}
															>
																{finding.placement}
															</Text>
														</View>
													</Pressable>
												</DragSource>
												<Pressable
													onPress={() =>
														run(() => resolveFinding(finding.id, note.id))
													}
													accessibilityRole="button"
													accessibilityLabel={t("newNote.markResolvedNamed", {
														name: finding.symbolType.name,
													})}
													style={[styles.btn, styles.btnGhost, styles.btnSm]}
												>
													<Icon name="check" color={colors.text} size={18} />
													<Text
														style={[
															styles.btnText,
															styles.btnGhostText,
															styles.btnSmText,
														]}
													>
														{t("newNote.markResolved")}
													</Text>
												</Pressable>
											</View>
										);
									})}
								</View>
							)}
							{/* Filters the symbols by name. */}
							<TextInput
								value={search}
								onChangeText={setSearched}
								placeholder={t("newNote.searchSymbol")}
								placeholderTextColor={colors.textPlaceholder}
								style={styles.input}
							/>
							{/* One group per category. A group with no matching symbols are left out. */}
							{(Object.keys(categoryNames) as SymbolCategory[]).map(
								(category) => {
									const symbols = symbolTypes.filter(
										(symbol) =>
											symbol.category === category &&
											symbol.name.toLowerCase().includes(query),
									);
									if (symbols.length === 0) {
										return null;
									}
									return (
										<View key={category} style={{ gap: 8 }}>
											<Text style={styles.label}>
												{t(categoryNames[category])}
											</Text>
											<View
												style={{
													flexDirection: "row",
													flexWrap: "wrap",
													gap: 8,
												}}
											>
												{symbols.map((symbol) => {
													const item: Item = { kind: "symbol", symbol };
													const on =
														armed?.kind === "symbol" &&
														armed.symbol.id === symbol.id;
													return (
														<DragSource
															key={symbol.id}
															onStart={() => startDrag(item)}
															onMove={(x, y) => moveDrag(item, x, y)}
															onEnd={(x, y) => endDrag(item, x, y)}
														>
															<Pressable
																onPress={() => setArmed(item)}
																accessibilityRole="button"
																accessibilityState={{ selected: on }}
																style={{
																	width: 78,
																	minHeight: 88,
																	alignItems: "center",
																	justifyContent: "center",
																	gap: 6,
																	paddingVertical: 6,
																	paddingHorizontal: 2,
																	borderWidth: 1.5,
																	borderColor: on
																		? colors.accent
																		: colors.border,
																	borderRadius: 12,
																	backgroundColor: on
																		? colors.accentSoft
																		: colors.surface,
																}}
															>
																<SymbolIcon icon={symbol.icon} size={30} />
																<Text
																	selectable={false}
																	style={[
																		styles.xs,
																		{
																			width: "100%",
																			fontSize: 12,
																			fontWeight: "700",
																			textAlign: "center",
																			color: colors.text,
																		},
																	]}
																>
																	{symbol.name}
																</Text>
															</Pressable>
														</DragSource>
													);
												})}
											</View>
										</View>
									);
								},
							)}
							{/* Explains the symbols: the shape shows the type, the color shows the status. */}
							<View style={[styles.row, { gap: 8 }]}>
								<Text style={[styles.xs, styles.muted]}>
									{t("newNote.symbolLegend")}
								</Text>
								<View
									style={{
										width: 10,
										height: 10,
										borderRadius: 5,
										backgroundColor: colors.accent,
									}}
								/>
								<Text style={[styles.xs, styles.muted]}>
									{t("newNote.activeFinding")}
								</Text>
								<View
									style={{
										width: 10,
										height: 10,
										borderRadius: 5,
										backgroundColor: colors.textMuted,
									}}
								/>
								<Text style={[styles.xs, styles.muted]}>
									{t("newNote.resolvedFinding")}
								</Text>
							</View>
						</View>
					</View>

					{/* Middle: the image of the foot */}
					<View style={[styles.card, { flexGrow: 1, flexBasis: 340 }]}>
						<View style={[styles.cardHead, { justifyContent: "flex-start" }]}>
							<FootTabs
								patient={patient}
								note={note}
								side={side}
								view={view}
								onSelect={selectImage}
								badge={(s, v) => markedOn(note, s, v).length}
							/>
						</View>
						<View
							style={[
								styles.cardBody,
								{
									gap: 12,
									backgroundColor: colors.background,
									borderBottomLeftRadius: 16,
									borderBottomRightRadius: 16,
								},
							]}
						>
							<Text style={styles.label}>
								{t(`side.${side}`)} · {t(`view.${view}`).toLowerCase()}
							</Text>
							{/* The picture. Tapping places the chosen item. Its markers are the findings placed. */}
							<FootCanvas
								canvasRef={canvasRef}
								testId="annotation-canvas"
								side={side}
								view={view}
								photoUrl={photoUrl}
								highlight={armed !== null}
								onPress={(position) => armed && place(armed, position)}
								markers={onThisImage.map((registration) => ({
									id: registration.id,
									position: registration.position ?? { x: 0, y: 0 },
									icon: registration.finding.symbolType.icon,
									label: registration.finding.symbolType.name,
								}))}
							>
								{photoUrl && (
									<View
										style={[
											styles.chip,
											{
												position: "absolute",
												left: 12,
												right: 12,
												backgroundColor: colors.surfaceDark,
											},
										]}
									>
										<Text
											style={[styles.chipText, { color: colors.textInverse }]}
										>
											{t("newNote.newPhoto")}
										</Text>
									</View>
								)}
							</FootCanvas>
							<Text
								style={[
									styles.text,
									styles.small,
									styles.muted,
									{ textAlign: "center" },
								]}
							>
								{hint}
							</Text>
						</View>
					</View>
					{/* Right: earlier findings, and what has been placed today */}
					<View style={[styles.stack, { width: 340 }]}>
						{/* Follow up: show the last consultation and the findings elsewhere. First consultation shows a guide. */}
						{previousNote ? (
							<>
								<View style={styles.card}>
									<View style={styles.cardHead}>
										<Text style={styles.h3}>{t("newNote.lastVisit")}</Text>
										<Text style={[styles.xs, styles.muted]}>
											{formatDate(
												previousNote.approvedDate ?? previousNote.createdDate,
											)}
											{" · "}
											{t(`side.${side}`)} · {t(`view.${view}`).toLowerCase()}
										</Text>
									</View>
									<View style={[styles.cardBody, { gap: 12 }]}>
										<FootCanvas
											side={side}
											view={view}
											photoUrl={
												previousImage?.photo && fileUrl
													? fileUrl(previousImage.photo)
													: null
											}
											width={160}
											height={224}
											markers={previousMarks.map((registration) => ({
												id: registration.id,
												position: registration.position ?? { x: 0, y: 0 },
												icon: registration.finding.symbolType.icon,
												label: registration.finding.symbolType.name,
											}))}
										/>
										{previousMarks.length === 0 && (
											<Text style={[styles.text, styles.small, styles.muted]}>
												{t("newNote.noFindingsOnImage")}
											</Text>
										)}
										{previousMarks.map((registration) => (
											<Text
												key={registration.id}
												style={[styles.text, styles.small]}
											>
												<Text style={{ fontWeight: "700" }}>
													{registration.finding.symbolType.name}
												</Text>{" "}
												{registration.objective || t("finding.noObjective")}{" "}
												<Text style={{ fontWeight: "700" }}>
													{t("newNote.plan")}
												</Text>{" "}
												{registration.treatmentPlan || t("finding.noPlan")}
											</Text>
										))}
									</View>
								</View>
								<View style={styles.card}>
									<View style={styles.cardHead}>
										<Text style={styles.h3}>{t("newNote.otherLocations")}</Text>
									</View>
									<View style={[styles.cardBody, { gap: 8 }]}>
										{elsewhere.length === 0 && (
											<Text style={[styles.text, styles.small, styles.muted]}>
												{t("newNote.noOtherFindings")}
											</Text>
										)}
										{elsewhere.map(({ finding, side: s, view: v }) => (
											<Pressable
												key={`${s}-${v}-${finding.id}`}
												onPress={() => selectImage(s, v)}
												accessibilityRole="button"
												style={[
													styles.row,
													{
														flexWrap: "nowrap",
														padding: 10,
														borderWidth: 1,
														borderColor: colors.border,
														borderRadius: 12,
													},
												]}
											>
												<SymbolIcon icon={finding.symbolType.icon} size={24} />
												<View style={{ flex: 1 }}>
													<Text style={[styles.text, { fontWeight: "700" }]}>
														{finding.symbolType.name}
													</Text>
													<Text style={[styles.xs, styles.muted]}>
														{t(`side.${s}`)} · {t(`view.${v}`).toLowerCase()}
													</Text>
												</View>
											</Pressable>
										))}
									</View>
								</View>
							</>
						) : (
							<View style={styles.card}>
								<View style={styles.cardHead}>
									<Text style={styles.h3}>
										{t("noteTitle.firstConsultation")}
									</Text>
								</View>
								<View style={[styles.cardBody, styles.stack]}>
									<Text style={[styles.text, styles.small, styles.muted]}>
										{t("newNote.firstVisitHint")}
									</Text>
									{[
										t("newNote.dragSymbol"),
										t("newNote.switchImageHint"),
										t("newNote.describeNextStep"),
									].map((tip, index) => (
										<View
											key={tip}
											style={[
												styles.row,
												{ flexWrap: "nowrap", alignItems: "flex-start" },
											]}
										>
											<View style={[styles.chip, styles.chipNew]}>
												<Text style={[styles.chipText, styles.chipNewText]}>
													{index + 1}
												</Text>
											</View>
											<Text style={[styles.text, styles.small, { flex: 1 }]}>
												{tip}
											</Text>
										</View>
									))}
								</View>
							</View>
						)}
						{/* Everything placed in this note, on all four pictures. Each can be removed. */}
						<View style={[styles.card, styles.cardPad, styles.stack]}>
							<Text style={styles.label}>{t("newNote.placedToday")}</Text>
							{note.registrations.length === 0 && (
								<Text style={[styles.text, styles.small, styles.muted]}>
									{t("newNote.noPlacedFindings")}
								</Text>
							)}
							{note.registrations.map((registration) => {
								const resolved = registration.type === "resolved";
								return (
									<View
										key={registration.id}
										style={[
											styles.row,
											{
												flexWrap: "nowrap",
												gap: 8,
												padding: 12,
												borderWidth: 1.5,
												borderColor: resolved ? colors.border : colors.accent,
												borderRadius: 14,
											},
										]}
									>
										<SymbolIcon
											icon={registration.finding.symbolType.icon}
											size={28}
											resolved={resolved}
										/>
										<View style={{ flex: 1 }}>
											<Text style={[styles.text, { fontWeight: "700" }]}>
												{registration.finding.symbolType.name}
											</Text>
											{registration.finding.placement !== "" && (
												<Text style={[styles.text, styles.small, styles.muted]}>
													{registration.finding.placement}
												</Text>
											)}
										</View>
										<View
											style={[
												styles.chip,
												resolved ? styles.chipDone : styles.chipNew,
											]}
										>
											<Text
												style={[
													styles.chipText,
													resolved ? styles.chipDoneText : styles.chipNewText,
												]}
											>
												{t(`newNote.badge.${registration.type}`)}
											</Text>
										</View>
										<Pressable
											onPress={() => run(() => removeFinding(registration.id))}
											accessibilityRole="button"
											accessibilityLabel={t("newNote.removeNamed", {
												name: registration.finding.symbolType.name,
											})}
											style={[
												styles.btn,
												styles.btnGhost,
												styles.btnSm,
												{ minHeight: 32, paddingHorizontal: 8 },
											]}
										>
											<Text
												style={[
													styles.btnText,
													styles.btnGhostText,
													styles.btnSmText,
												]}
											>
												{t("newNote.remove")}
											</Text>
										</Pressable>
									</View>
								);
							})}
						</View>
					</View>
				</View>

				{error && (
					<View style={[styles.notice, styles.noticeWarn]}>
						<Text style={styles.noticeText}>{error}</Text>
					</View>
				)}
			</ScrollView>

			{/* The symbol that follows the finger while it is dragged. */}
			{dragging && (
				<View
					style={{
						position: "absolute",
						left: dragging.x - rootOrigin.current.x - 22,
						top: dragging.y - rootOrigin.current.y - 22,
						width: 44,
						height: 44,
						alignItems: "center",
						justifyContent: "center",
						borderRadius: 12,
						backgroundColor: colors.surface,
						boxShadow: shadows.raised,
						pointerEvents: "none",
					}}
				>
					<SymbolIcon icon={iconOf(dragging.item)} size={30} />
				</View>
			)}
		</View>
	);
}
