import { type MutableRefObject, useEffect, useRef, useState } from "react";
import {
	Image,
	Pressable,
	ScrollView,
	Text,
	TextInput,
	View,
} from "react-native";
import { colors, styles } from "../../../styles";
import { fileUrl } from "../../api/http";
import {
	composeJournalText,
	editDraftText,
} from "../../api/journalAdministration";
import { footDrawing } from "../../assets/feet";
import AuthImage from "../../components/AuthImage";
import SymbolIcon from "../../components/SymbolIcon";
import type { JournalField } from "../../types/common";
import type { JournalNote } from "../../types/journal";
import type { Patient } from "../../types/organisation";
import { PageHead, registrationNames, UiIcon } from "./newNoteParts";

interface JournalTextStepScreenProps {
	/* Filled with a function that saves unsaved text and once, so the flow can call it before approving. */
	flushRef?: MutableRefObject<(() => Promise<void>) | null>;
	patient: Patient;
	/* The draft being written */
	note: JournalNote;
}

// The three text. "composed" marked the ones that can be filled in from the findings.
const fields: { field: JournalField; label: string; composed: boolean }[] = [
	{ field: "subjective", label: "Subjektiv", composed: false },
	{ field: "objective", label: "Objektiv", composed: true },
	{ field: "treatmentPlan", label: "Behandlingsplan", composed: true },
];

/**
 * Step 5, "Journaltekst": the three texts of the journal, aka. subjective, objective, and treatment plan.
 *
 * Objective and treatment plan can be filled in from the descriptions in step 4, but they can still be
 * edited freely.
 *
 * The text is saved shortly after the user stops typing and when a field is left. After approval, the text
 * is locked.
 **/

export default function JournalTextStepScreen({
	note,
	patient,
	flushRef,
}: JournalTextStepScreenProps) {
	const [text, setText] = useState<Record<JournalField, string>>({
		// The text in the three fields.
		subjective: note.subjective,
		objective: note.objective,
		treatmentPlan: note.treatmentPlan,
	});

	// The text as last sent to the backend. Used to save only what has changed.
	const saved = useRef({ ...text });
	const [savedAt, setSavedAt] = useState<string | undefined>(note.lastSaved);
	const [error, setError] = useState<string | null>(null);

	// Values for the overview image on the right.
	const findings = note.registrations;
	/**
	 * Counts the findings that have text in a field, so the chip only offers to
	 * collect text that exists. The subjective field has no findings text.
	 *
	 * @param field - The journal field.
	 * @returns How many findings have text in the field.
	 */
	const sources = (field: JournalField) =>
		field === "subjective"
			? 0
			: findings.filter(
					(r) =>
						r[field].trim() !== "" ||
						(field === "objective" && r.type === "resolved"),
				).length;
	const photos = note.overviewImages.filter((image) => image.photo);
	const drawings = Math.max(0, 4 - photos.length);
	// The picture shown as a small thumbnail, which is the first photo, or else the first picture of the note.
	const shown = photos[0] ?? note.overviewImages[0];
	const shownFoot = patient.feet.find((foot) => foot.id === shown?.footId);

	/**
	 * Shows the error message on the screen.
	 *
	 * @param failure - The caught error.
	 */
	function fail(failure: unknown) {
		setError(failure instanceof Error ? failure.message : String(failure));
	}

	// The newest text, read when a queued save runs, so an older save never writes over a newer text.
	const latest = useRef(text);
	latest.current = text;
	// The save wait for each other.
	const queue = useRef<Promise<void>>(Promise.resolve());
	const composing = useRef(false);

	/** Saves the fields that have changed since the last save. */
	async function save(): Promise<void> {
		const run = queue.current.then(async () => {
			for (const { field } of fields) {
				const current = latest.current[field];
				if (current !== saved.current[field]) {
					await editDraftText(note.id, field, current);
					saved.current[field] = current;
					setSavedAt(new Date().toISOString());
				}
			}
		});
		// A failed save must not stop the ones after it. The caller of this save still gets the error.
		queue.current = run.catch(() => undefined);
		return run;
	}

	if (flushRef) {
		flushRef.current = save;
	}
	// Autosave. Saves half a second after the user stops typing.
	// biome-ignore lint/correctness/useExhaustiveDependencies: autosaves half a second after the user stops typing.
	useEffect(() => {
		const timer = setTimeout(() => save().catch(fail), 500);
		return () => clearTimeout(timer);
	}, [text]);

	const saveRef = useRef(save);
	saveRef.current = save;
	useEffect(() => {
		return () => {
			saveRef.current().catch(() => undefined);
		};
	}, []);

	/** Saves the text, then fills in objective and treatment plan from the findings. */
	async function compose() {
		if (composing.current) return;
		composing.current = true;
		setError(null);
		try {
			await save();
			const composed = await composeJournalText(note.id);
			saved.current.objective = composed.objective;
			saved.current.treatmentPlan = composed.treatmentPlan;
			setText((current) => ({
				...current,
				objective: composed.objective,
				treatmentPlan: composed.treatmentPlan,
			}));
			setSavedAt(new Date().toISOString());
		} catch (failure) {
			fail(failure);
		} finally {
			composing.current = false;
		}
	}

	return (
		<View style={styles.screen}>
			<ScrollView contentContainerStyle={[styles.page, styles.stack]}>
				<PageHead
					note={note}
					title="Journaltekst"
					subtitle="Systemet har samlet noterne fra fundene i den overordnede journaltekst. Du kan frit redigere og supplere."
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
					{/* Left: the text */}
					<View
						style={[
							styles.card,
							styles.cardPad,
							styles.stack,
							{ flexGrow: 1, flexBasis: 420 },
						]}
					>
						{/* One field for each text. */}
						{fields.map(({ field, label, composed }) => (
							<View key={field} style={styles.field}>
								<View style={[styles.row, { justifyContent: "space-between" }]}>
									<Text style={styles.fieldLabel}>{label}</Text>
									{composed && sources(field) > 0 && (
										<Pressable
											onPress={compose}
											style={[styles.chip, styles.chipOutline]}
										>
											<UiIcon name="sparkle" color={colors.text} size={14} />
											<Text style={styles.chipText}>
												Samlet fra {sources(field)} fund
											</Text>
										</Pressable>
									)}
								</View>
								<TextInput
									testID={`note-text-${field}`}
									value={text[field]}
									onChangeText={(value) =>
										setText((current) => ({ ...current, [field]: value }))
									}
									onBlur={() => save().catch(fail)}
									multiline
									placeholderTextColor={colors.textPlaceholder}
									style={[styles.input, styles.textarea]}
								/>
							</View>
						))}
					</View>

					{/* Right: what is in the note */}
					<View
						style={[styles.stack, { width: 380, flexGrow: 0, flexBasis: 340 }]}
					>
						<View style={styles.card}>
							<View style={styles.cardHead}>
								<Text style={styles.h3}>Oversigt</Text>
								<View style={[styles.chip, styles.chipDraft]}>
									<View
										style={[
											styles.chipDot,
											{ backgroundColor: colors.textWarning },
										]}
									/>
									<Text style={[styles.chipText, styles.chipDraftText]}>
										Kladde
									</Text>
								</View>
							</View>
							{/* The thumbnail and how many pictures are photos and how many show the drawing of the foot. */}
							<View style={[styles.cardBody, styles.stack]}>
								<Text style={styles.label}>Billeder</Text>
								<View
									style={[
										styles.row,
										{ flexWrap: "nowrap", alignItems: "flex-end", gap: 12 },
									]}
								>
									<View
										style={{
											width: 72,
											height: 100,
											overflow: "hidden",
											borderRadius: 10,
											backgroundColor: colors.surfaceSoft,
										}}
									>
										{shown?.photo ? (
											<AuthImage
												source={{ uri: fileUrl(shown.photo) }}
												resizeMode="cover"
												style={{ width: "100%", height: "100%" }}
											/>
										) : (
											<Image
												source={footDrawing(
													shownFoot?.side ?? "right",
													shown?.view ?? "top",
												)}
												resizeMode="cover"
												style={{ width: "100%", height: "100%" }}
											/>
										)}
									</View>
									<View>
										<Text style={[styles.text, styles.small, styles.muted]}>
											{photos.length} oversigtsbillede
											{photos.length === 1 ? "" : "r"}
										</Text>
										<Text style={[styles.text, styles.small, styles.muted]}>
											{drawings} visning{drawings === 1 ? "" : "er"} med
											fodgrafik
										</Text>
									</View>
								</View>

								<Text style={styles.label}>Fund i denne notering</Text>
								{findings.length === 0 && (
									<Text style={[styles.text, styles.small, styles.muted]}>
										Ingen fund i denne notering.
									</Text>
								)}
								{findings.map((registration) => {
									const resolved = registration.type === "resolved";
									return (
										<View
											key={registration.id}
											style={[styles.row, { flexWrap: "nowrap", gap: 12 }]}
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
													<Text style={[styles.xs, styles.muted]}>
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
													{registrationNames[registration.type].long}
												</Text>
											</View>
										</View>
									);
								})}
							</View>
						</View>

						<View style={styles.notice}>
							<UiIcon name="lock" color={colors.textWarning} size={20} />
							<Text style={styles.noticeText}>
								Når noteringen er godkendt, låses teksten. Senere ændringer
								gemmes som rettelser med dato og navn.
							</Text>
						</View>
					</View>
				</View>

				{/* Tells that the text is locked one the note is approved. */}
				{error && (
					<View style={[styles.notice, styles.noticeWarn]}>
						<Text style={styles.noticeText}>{error}</Text>
					</View>
				)}
			</ScrollView>
		</View>
	);
}
