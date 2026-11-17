import { Text, View, Pressable, ScrollView, TextInput, Image, } from "react-native";
import { useState } from "react";
import { colors, styles } from "../../../styles";
import {
	describeFinding,
	removeFinding,
	uploadSubImage,
} from "../../api/findingAdministration";
import type { View as FootView, ImageFile } from "../../types/common";
import type { FindingRegistration } from "../../types/finding";
import type { JournalNote } from "../../types/journal";
import type { Side } from "../../types/foot";
import type { Patient } from "../../types/organisation";
import {
	FootCanvas,
	FootTabs,
	registrationNames,
	SymbolIcon,
	sideNames,
	UiIcons,
	viewNames,
	PageHead,
} from "./newNoteParts"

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
interface DescribeFindingsStepScreenProps {
	// The draft being written.
	note: JournalNote;
	patient: Patient;
	// Reloads the note after a change.
	refreshNote: () => Promise<void>;

	// Opens the camera. Returns null if it is cancelled.
	takePhoto: () => Promise<ImageFile | null>;

	fileUrl?: (file: string) => string;
}

// A finding counts as descrived as soon as the objective or treatment plan has text. 
const isDescribed = (registration: FindingRegistration) =>
	registration.objective !== "" || registration.treatmentPlan !== "";

export default function DescribeFindingsStepScreen({
	note,
	patient,
	refreshNote,
	takePhoto,
	fileUrl,
}: DescribeFindingsStepScreenProps) {
	// Only registrations marked on an image  are described. A resolved finding has nothing.
	const describable = note.registrations.filter(
		(registration) =>  registration.position && registration.overviewImageId,
	);

	// Which picture (foot and view) a registration is marked on. Used to start on the right one.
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
	// The finding that is open on the right, and its text.
	const [selectedId, setSelectedId] = useState<number | null>(
		first?.id ?? null,
	);
	const [placement, setPlacement] = useState(first?.finding.placement ?? "");
	const [objective, setObjective] = useState(first?.objective ?? "");
	const [plan, setPlan] = useState(first?.treatmentPlan ?? "");
	const [error, setError] = useState<string | null>(null);
	const [savedAt, setSavedAt] = useState<string | undefined>(note.lastSaved);

	// The open registration, found again in the note so it always shows the last latest saved data.
	const selected = describable.find(
		(registration => registration.id === selectedId)
	);

	// True if something has been typed that is not saved yet.
	const dirty = 
		selected !== undefined &&
		(placement !== selected.finding.placement ||
			objective !== selected.objective ||
			plan !== selected.treatmentPlan);

	// The overview image of the note for one foot and view.
	function imageOf(imageSide: Side, imageView: FootView) {
		const foot = patient.feet.find((candidate) => candidate.side === imageSide);
		return note.overviewImages.find(
			(candidate) =>
				candidate.footId === foot?.id && candidate.view === imageView,
		);
	}

	// The findings that are marked on one picture.
	function onImage(imageSide: Side, imageView: FootView) {
		const imageId = imageOf(imageSide, imageView)?.id;
		return describable.filter(
			(registration) => registration.overviewImageId === imageId,
		);
	}

	// Values for the picture that is shown now.
	const here = onImage(side, view);
	const image = imageOf(side, view);
	const photoUrl = image?.photo && fileUrl ? fileUrl(image.photo) : null;

	function fail(failure: unknown) {
		setError(failure instanceof Error ? failure.message : String(failure))
	}

	// Saves the open finding, but only if something has changed. 
	async function save() {
		if(!selected || !dirty ) {
			return;
		}
		await describeFinding(selected.id, placement, objective, plan);
		await refreshNote();
		setSavedAt(new Date().toISOString());
	}

	// Opens a finding (or none). The finding that was open is saved first.
	async function open(registration: FindingRegistration | undefined) {
		setError(null);
		try {
			await save();
		} catch (failure) {
			fail(failure);
			return;
		}
		setSelectedId(registration?.id ?? null);
		setPlacement(registration?.finding.placement ?? "");
		setObjective(registration?.objective ?? "");
		setPlan(registration?.treatmentPlan ?? "");
	}

	// Switches picture and opens the first finding on it.
	async function selectImage(imageSide: Side, imageView: FootView) {
		setSide(imageSide);
		setView(imageView);
		await open(onImage(imageSide, imageView)[0]);
	}

	// Runs a change, reloads the note, and updates the saved time.
	async function run(action: () => Promise<void>) {
		setError(null);
		try {
			await action();
			await refreshNote();
			setSavedAt(new Date().toISOString());
		} catch (failure) {
			fail(failure);
		}
	}

	return (
				<View style={styles.screen}>
			<ScrollView contentContainerStyle={[styles.page, styles.stack]}>
				<PageHead
					note={note}
					title="Beskriv fund"
					subtitle="Tryk på et symbol for at skrive objektiv beskrivelse og behandlingsplan for fundet."
					savedAt={savedAt}
				/>

				{/* Shown when nothing has been placed in step 3. */}
				{describable.length === 0 && (
					<View style={styles.notice}>
						<Text style={styles.noticeText}>
							Der er ingen fund at beskrive. Gå tilbage og placér fund.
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
								Tallet viser fund, der mangler beskrivelse
							</Text>
						</View>
						<View style={[styles.cardBody, { gap: 12 }]}>
							{/* One button for each finding on this picture. A tick means it has been described. */}
							<View style={[styles.row, { gap: 8 }]}>
								<Text style={styles.label}>Fund i denne notering</Text>
								{here.map((registration) => {
									const on = registration.id === selectedId;
									return (
										<Pressable
											key={registration.id}
											onPress={() => open(registration)}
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
												iconKey={registration.finding.symbolType.icon}
												color={colors.textAccent}
												size={20}
											/>
											<Text style={[styles.text, { fontWeight: "700" }]}>
												{registration.finding.symbolType.name}
											</Text>
											{isDescribed(registration) && (
												<UiIcons name="check" color={colors.text} size={16} />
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
									{sideNames[side]} - {viewNames[view].toLowerCase()}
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
										iconKey: registration.finding.symbolType.icon,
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
									Tryk på en markering på billedet for åbne dens
									journaloplysninger.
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
								<Text style={styles.label}>Valgt fund</Text>
								<Text style={[styles.xs, styles.muted]}>
									{describable.indexOf(selected) + 1} af {describable.length}
								</Text>
							</View>
							<View style={[styles.cardBody, styles.stack]}>
								<View style={[styles.row, { flexWrap: "nowrap", gap: 14 }]}>
									<SymbolIcon
										iconKey={selected.finding.symbolType.icon}
										color={colors.textAccent}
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
											? "Nyt fund - oprettes i dag"
											: registrationNames[selected.type].long}
									</Text>
								</View>
								
								{/* The three texts of the findings */}
								<View style={styles.field}>
									<Text style={styles.fieldLabel}>Placering</Text>
									<TextInput
										value={placement}
										onChangeText={setPlacement}
										placeholderTextColor={colors.textPlaceholder}
										style={styles.input}
									/>
								</View>
								<View style={styles.field}>
									<Text style={styles.fieldLabel}>Objektiv</Text>
									<TextInput
										value={objective}
										onChangeText={setObjective}
										multiline
										placeholderTextColor={colors.textPlaceholder}
										style={[styles.input, styles.textarea]}
									/>
								</View>
								<View style={styles.field}>
									<Text style={styles.fieldLabel}>Behandlingsplan</Text>
									<TextInput
										value={plan}
										onChangeText={setPlan}
										multiline
										placeholderTextColor={colors.textPlaceholder}
										style={[styles.input, styles.textarea]}
									/>
								</View>

								{/* Close-up photos already taken, and a button to take another. */}
								<View style={styles.field}>
									<Text style={styles.fieldLabel}>Nærbilleder</Text>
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
												{fileUrl && (
													<Image
														source={{ uri: fileUrl(closeUp.file) }}
														resizeMode="cover"
														style={{ width: "100%", height: "100%" }}
													/>
												)}
											</View>
										))}
										<Pressable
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
											<UiIcons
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
												Tag nærbillede
											</Text>
										</Pressable>
									</View>
								</View>

								{/* Saved the open finding. */}
								<Pressable
									onPress={() => run(save)}
									style={[
										styles.btn,
										styles.btnPrimary,
										styles.btnBlock,
										styles.btnLg,
									]}
								>
									<UiIcons name="check" color={colors.textInverse} size={20} />
									<Text
										style={[
											styles.btnText,
											styles.btnPrimaryText,
											styles.btnLgText,
										]}
									>
										Gem fund
									</Text>
								</Pressable>

								{/* Removes the finding from the note, then opens another one if there is any. */}
								<Pressable
									onPress={() =>
										run(async () => {
											await removeFinding(selected.id);
											await open(
												describable.find(
													(registration) => registration.id !== selected.id,
												),
											);
										})
									}
									style={[styles.btn, styles.btnGhost, styles.btnBlock]}
								>
									<UiIcons name="trash" color={colors.text} size={20} />
									<Text style={[styles.btnText, styles.btnGhostText]}>
										Fjern fund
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
