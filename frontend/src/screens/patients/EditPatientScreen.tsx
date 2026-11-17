import {
	ActivityIndicator,
	Modal,
	Pressable,
	ScrollView,
	StyleSheet,
	Text,
	TextInput,
	View,
	type TextInputProps,
} from "react-native"
import { useCallback, useEffect, useState } from "react"

import { Id } from "../../types/common"
import { HealthEntry, Patient, PatientData, PatientOverview } from "../../types/organisation"
import { JournalNote } from "../../types/journal"
import { deletePatient, getPatientOverview, updateMasterData, updatePatientHealthData } from "../../api/patientAdministration"
import { colors, styles } from "../../../styles"
import { t } from "../../i18n"
import { ArrowLeftSvg, BinSvg, CaveSvg, CheckSvg, DiagnosisSvg, FlagSvg, MedicationSvg } from "../../components/Svg"
import { formatDate } from "../../utils/format"
import { H1, H3 } from "../../components/HTML"
import { Card, CardBody, CardHead } from "../../components/Card"


// --------------------------------------------------------------------------
// TODO
// --------------------------------------------------------------------------

// TODO: add insert app header

// TODO: make the backend

// TODO: sanitze

// TODO: feedback on invalid input

// --------------------------------------------------------------------------
// Types
// --------------------------------------------------------------------------

interface EditPatientScreenProps {
	patientId: Id,
	patient?: PatientOverview | undefined,
	onClose?: () => void,
	onDeleted?: () => void,
}

type EditableCategory = "allergy" | "diagnosis" | "medication";

interface MasterForm {
	firstName: string,
	lastName: string,
	dateOfBirth: string,
	phone: string,
	email: string,
	occupation: string,
	address: string,
	naturalRemedies: string,
	other: string,
}

interface Draft {
	key: string,
	id?: HealthEntry["id"],
	name: string,
	description: string,
	important: boolean,
}

type Drafts = Record<EditableCategory, Draft[]>;


// --------------------------------------------------------------------------
// Helpers
// --------------------------------------------------------------------------

function toMasterForm(p: Patient): MasterForm {
	return {
		firstName: p.firstName,
		lastName: p.lastName,
		dateOfBirth: formatDate(p.dateOfBirth),
		phone: p.phone,
		email: p.email,
		occupation: p.occupation,
		address: p.address,
		naturalRemedies: p.naturalRemedies,
		other: p.other,
	};
}

function toPatientData(f: MasterForm): PatientData {
	return {
		person: {
			firstName: f.firstName,
			lastName: f.lastName,
			phone: f.phone,
			email: f.email,
			address: f.address,
			dateOfBirth: toIsoDate(f.dateOfBirth),
		},
		occupation: f.occupation,
		naturalRemedies: f.naturalRemedies,
		other: f.other,
	};
}

/** "dd.MM.yyyy" -> "yyyy-MM-dd" */
function toIsoDate(input: string): string {
	const m = input.trim().match(/^(\d{1,2})[.\-/](\d{1,2})[.\-/](\d{4})$/);
	if (!m) return input;
	return `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
}

const sameJson = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

function getDeletionSummary(journalHistory: JournalNote[] | null) {
	const notes = journalHistory ?? [];
	const registrations = notes.flatMap((n) => n.registrations);

	return {
		notes: notes.length,
		corrections: notes.reduce((sum, n) => sum + n.corrections.length, 0),
		images:
			notes.reduce((sum, n) => sum + n.overviewImages.length, 0) +
			registrations.reduce((sum, r) => sum + r.closeUps.length, 0),
		findings: new Set(registrations.map((r) => r.finding.id)).size,
	};
}


const CATEGORIES: {
	category: EditableCategory;
	label: string;
	addPlaceholder: string;
	icon: React.ReactNode;
}[] = [
	{
		category: "allergy",
		label: t("editPatient.allergies"),
		addPlaceholder: t("editPatient.addAllergy"),
		icon: <CaveSvg color={colors.text} />,
	},
	{
		category: "diagnosis",
		label: t("patientHealthCard.diagnoses"),
		addPlaceholder: t("editPatient.addDiagnosis"),
		icon: <DiagnosisSvg color={colors.text} />,
	},
	{
		category: "medication",
		label: t("patientHealthCard.medicin"),
		addPlaceholder: t("editPatient.addMedication"),
		icon: <MedicationSvg color={colors.text} />,
	},
];

let nextKey = 0;
const blank = (): Draft => ({ key: `new-${nextKey++}`, name: "", description: "", important: false });

const isBlank = (d: Draft) => d.name === "" && d.description === "";

function toDrafts(entries: HealthEntry[]): Drafts {
	const forCategory = (category: EditableCategory): Draft[] => [
		...entries
			.filter((e) => e.category === category)
			.map((e) => ({
				key: String(e.id),
				id: e.id,
				name: e.name,
				description: e.description,
				important: e.important,
			})),
		blank(),
	];

	return {
		allergy: forCategory("allergy"),
		diagnosis: forCategory("diagnosis"),
		medication: forCategory("medication"),
	};
}

function collectEntries(drafts: Drafts): HealthEntry[] {
	let tempId = -1;

	return CATEGORIES.flatMap(({ category }) =>
		drafts[category]
			.filter((d) => d.name.trim() !== "")
			.map((d) => ({
				id: d.id ?? tempId--,
				category,
				name: d.name.trim(),
				description: d.description.trim(),
				important: d.important,
			})),
	);
}

type TranslationKey = Parameters<typeof t>[0];

const plural = (key: string, n: number) => t(`${key}_${n === 1 ? "one" : "plural"}` as TranslationKey, { count: n });

// --------------------------------------------------------------------------
// Screen
// --------------------------------------------------------------------------

export default function EditPatientScreen({ patientId, patient, onClose, onDeleted }: EditPatientScreenProps) {
	const [patientOW, setActualPatientData] = useState<PatientOverview | undefined>(patient);
	const [error, setError] = useState(false);

	const load = useCallback(async () => {
		try {
			setActualPatientData(await getPatientOverview(patientId));
		} catch {
			setError(true);
			// setError(false);
		}
	}, [patientId]);

	useEffect(() => {
		// We reuse from PatientOverviewScreen, if possible
		if (!patientOW) load();
	}, [patientOW, load]);

	if (error) {
		return (
			<View style={[styles.screen, styles.page]}>
				<Text style={[styles.text, styles.muted]}>{t("patientOverview.loadError")}</Text>
			</View>
		);
	}

	if (!patientOW) {
		return (
			<View style={[styles.screen, styles.page]}>
				<ActivityIndicator color={colors.accent} />
			</View>
		);
	}

	return (
		<EditPatientContent
			patientId={patientId}
			patient={patientOW.patient}
			journalHistory={patientOW.journalHistory}
			onClose={onClose}
			onDeleted={onDeleted ?? onClose}
		/>
	);
}


// --------------------------------------------------------------------------
// Form
// --------------------------------------------------------------------------

function EditPatientContent({
	patientId,
	patient,
	journalHistory,
	onClose,
	onDeleted,
}: {
	patientId: Id;
	patient: Patient;
	journalHistory: JournalNote[] | null;
	onClose?: () => void;
	onDeleted?: () => void;
}) {
	const [initial] = useState(() => ({
		master: toPatientData(toMasterForm(patient)),
		health: collectEntries(toDrafts(patient.healthEntries)),
	}));

	const [form, setForm] = useState<MasterForm>(() => toMasterForm(patient));
	const [drafts, setDrafts] = useState<Drafts>(() => toDrafts(patient.healthEntries));

	const [saving, setSaving] = useState(false);
	const [saveFailed, setSaveFailed] = useState(false);

	const [confirmDelete, setConfirmDelete] = useState(false);
	const [deleting, setDeleting] = useState(false);
	const [deleteFailed, setDeleteFailed] = useState(false);
	const [requestedByPatient, setRequestedByPatient] = useState(false);
	const summary = getDeletionSummary(journalHistory);

	const set = (key: keyof MasterForm) => (value: string) => setForm((f) => ({ ...f, [key]: value }));

	function updateDraft(category: EditableCategory, key: string, patch: Partial<Draft>) {
		setDrafts((prev) => {
			const list = prev[category].map((d) => (d.key === key ? { ...d, ...patch } : d));
			if (!isBlank(list[list.length - 1])) list.push(blank());
			return { ...prev, [category]: list };
		});
	}

	function removeDraft(category: EditableCategory, key: string) {
		setDrafts((prev) => ({ ...prev, [category]: prev[category].filter((d) => d.key !== key) }));
	}

	async function handleSave() {
		setSaving(true);
		setSaveFailed(false);

		try {
			const master = toPatientData(form);
			const health = collectEntries(drafts);

			if (!sameJson(master, initial.master)) await updateMasterData(patientId, master);
			if (!sameJson(health, initial.health)) await updatePatientHealthData(patientId, health);

			onClose?.();
		} catch {
			setSaveFailed(true);
		} finally {
			setSaving(false);
		}
	}

	async function handleDelete() {
		setDeleting(true);
		setDeleteFailed(false);

		try {
			await deletePatient(patientId, requestedByPatient);
			setConfirmDelete(false);
			onDeleted?.();
		} catch {
			setDeleteFailed(true);
		} finally {
			setDeleting(false);
		}
	}

	return (
		<View style={styles.screen}>
		{/* TODO: insert app header */}
			<ScrollView contentContainerStyle={styles.page}>
				<View style={[styles.stack, css.column]}>
					<View>
						<Pressable accessibilityRole="button" onPress={onClose} style={styles.hlabel}>
							<ArrowLeftSvg width={12} height={12} color={colors.textAccent} />
							<Text style={[styles.linkBtn, styles.xs]}>
								{patient.firstName} {patient.lastName}
							</Text>
						</Pressable>

						<H1>{t("editPatient.title")}</H1>
						<Text style={[styles.pageSub, styles.small]}>{t("editPatient.subtitle")}</Text>
					</View>

					{/* Masterdata */}
					<Card>
						<CardHead>
							<H3>{t("editPatient.mastertdata")}</H3>
							<Text style={[styles.xs, css.cardHint]}>{t("editPatient.mastertdataHint")}</Text>
						</CardHead>

						<CardBody>
							<View style={styles.formGrid}>
								<Field label={t("generic.firstName")} value={form.firstName} onChangeText={set("firstName")} />
								<Field label={t("generic.lastName")} value={form.lastName} onChangeText={set("lastName")} />
								<Field label={t("generic.birthDate")} value={form.dateOfBirth} onChangeText={set("dateOfBirth")} />
								<Field label={t("generic.phone")} value={form.phone} onChangeText={set("phone")} keyboardType="phone-pad" />
								<Field label={t("generic.email")} value={form.email} onChangeText={set("email")} keyboardType="email-address" autoCapitalize="none" />
								<Field label={t("generic.occupation")} value={form.occupation} onChangeText={set("occupation")} />
								<Field wide label={t("generic.address")} value={form.address} onChangeText={set("address")} />
							</View>
						</CardBody>
					</Card>

					{/* Healthdata */}
					<Card>
						<CardHead>
							<H3>{t("editPatient.mastertdata")}</H3>
							<Text style={[styles.xs, css.cardHint]}>{t("editPatient.mastertdataHint")}</Text>
						</CardHead>

						<CardBody>
							<View style={styles.stack}>
								{CATEGORIES.map(({ category, label, addPlaceholder, icon }) => (
									<View key={category} style={css.group}>
										<View style={styles.hlabel}>
											{icon}
											<Text style={styles.fieldLabel}>{label}</Text>
										</View>

										<View style={styles.hlist}>
											{drafts[category].map((draft) => (
												<HealthRow
													key={draft.key}
													draft={draft}
													addPlaceholder={addPlaceholder}
													onChange={(patch) => updateDraft(category, draft.key, patch)}
													onRemove={() => removeDraft(category, draft.key)}
												/>
											))}
										</View>

										<Text style={styles.fieldHint}>{t("editPatient.newRowHint")}</Text>
									</View>
								))}

								<View style={styles.formGrid}>
									<Field label={t("generic.naturalMedication")} value={form.naturalRemedies} onChangeText={set("naturalRemedies")} />
									<Field label={t("generic.other")} value={form.other} onChangeText={set("other")} />
								</View>
							</View>
						</CardBody>
					</Card>

					{/* Delete patient */}
					<View style={[styles.card, styles.cardPad, styles.row, css.deleteRow]}>
						<View style={css.deleteText}>
							<H3>{t("editPatient.deletionTitle")}</H3>
							<Text style={[styles.xs, styles.muted]}>{t("editPatient.deletionDescription")}</Text>
						</View>

						<Pressable
							accessibilityRole="button"
							onPress={() => setConfirmDelete(true)}
							style={({ pressed }) => [
								styles.btn,
								styles.btnSecondary,
								styles.btnSm,
								pressed && styles.btnSecondaryPressed,
							]}
						>
							<BinSvg color={colors.textStrong} />
							<Text style={[styles.btnText, styles.btnSmText, styles.btnSecondaryText]}>
								{t("editPatient.delete")}
							</Text>
						</Pressable>
					</View>
				</View>
			</ScrollView>

			<View style={styles.actionbar}>
				<View style={styles.actionbarInner}>
					<Pressable
						accessibilityRole="button"
						onPress={onClose}
						style={({ pressed }) => [styles.btn, styles.btnGhost, pressed && styles.btnGhostPressed]}
					>
						<Text style={[styles.btnText, styles.btnGhostText]}>{t("generic.cancel")}</Text>
					</Pressable>

					<View style={styles.spacer} />

					{saveFailed && <Text style={styles.actionbarHint}>{t("editPatient.saveError")}</Text>}

					<Pressable
						accessibilityRole="button"
						disabled={saving}
						onPress={handleSave}
						style={({ pressed }) => [
							styles.btn,
							styles.btnPrimary,
							pressed && styles.btnPrimaryPressed,
							saving && styles.btnDisabled,
						]}
					>
						<CheckSvg color={colors.textInverse} />
						<Text style={[styles.btnText, styles.btnPrimaryText]}>{t("editPatient.save")}</Text>
					</Pressable>
				</View>
			</View>

			{/* Confirm deletion */}
			<Modal transparent animationType="fade" visible={confirmDelete} onRequestClose={() => setConfirmDelete(false)}>
				<View style={styles.dialog}>
					<View style={styles.dialogPanel}>
						<Pressable
							accessibilityRole="button"
							accessibilityLabel={t("generic.cancel")}
							onPress={() => setConfirmDelete(false)}
							style={({ pressed }) => [styles.iconBtn, styles.dialogClose, pressed && styles.iconBtnPressed]}
						>
							<BinSvg width={20} height={20} color={colors.textStrong} />
						</Pressable>

						<View style={styles.iconHero}>
							<CaveSvg color={colors.textWarning} />
						</View>

						<Text style={[styles.h2, styles.dialogTitle]}>
							{t("editPatient.deletionConfirmTitle", { name: `${patient.firstName} ${patient.lastName}` })}
						</Text>
						<Text style={[styles.text, styles.muted]}>{t("editPatient.deletionConfirmIntro")}</Text>

						<View style={css.deleteList}>
							<Text style={[styles.text, styles.small]}>• {t("editPatient.deleteListMaster")}</Text>
							<Text style={[styles.text, styles.small]}>
								• {t("editPatient.deleteListJournal", {
									notes: plural("editPatient.noteCount", summary.notes),
									corrections: plural("editPatient.correctionCount", summary.corrections),
								})}
							</Text>
							<Text style={[styles.text, styles.small]}>
								• {t("editPatient.deleteListMedia", {
									images: plural("editPatient.imageCount", summary.images),
									findings: plural("editPatient.findingCount", summary.findings),
								})}
							</Text>
						</View>

						<Pressable
							accessibilityRole="checkbox"
							accessibilityState={{ checked: requestedByPatient }}
							onPress={() => setRequestedByPatient(!requestedByPatient)}
							style={styles.check}
						>
							<View style={[styles.checkBox, requestedByPatient && styles.checkBoxOn]}>
								{requestedByPatient && <CheckSvg width={14} height={14} color={colors.textInverse} />}
							</View>
							<Text style={styles.checkText}>{t("editPatient.deletionRequestedByPatient")}</Text>
						</Pressable>

						{deleteFailed && <Text style={styles.fieldHint}>{t("editPatient.deletionError")}</Text>}

						<View style={styles.dialogActions}>
							<Pressable
								accessibilityRole="button"
								onPress={() => setConfirmDelete(false)}
								style={({ pressed }) => [styles.btn, styles.btnSecondary, pressed && styles.btnSecondaryPressed]}
							>
								<Text style={[styles.btnText, styles.btnSecondaryText]}>{t("generic.cancel")}</Text>
							</Pressable>

							<Pressable
								accessibilityRole="button"
								disabled={deleting}
								onPress={handleDelete}
								style={({ pressed }) => [
									styles.btn,
									styles.btnDark,
									pressed && styles.btnDarkPressed,
									deleting && styles.btnDisabled,
								]}
							>
								<BinSvg color={colors.textInverse} />
								<Text style={[styles.btnText, styles.btnDarkText]}>{t("editPatient.deleteConfirm")}</Text>
							</Pressable>
						</View>
					</View>
				</View>
			</Modal>
		</View>
	);
}


// --------------------------------------------------------------------------
// Subcomponents
// --------------------------------------------------------------------------


function Input({ style, ...props }: TextInputProps) {
	const [focused, setFocused] = useState(false);

	return (
		<TextInput
			placeholderTextColor={colors.textPlaceholder}
			{...props}
			onFocus={(e) => {
				setFocused(true);
				props.onFocus?.(e);
			}}
			onBlur={(e) => {
				setFocused(false);
				props.onBlur?.(e);
			}}
			style={[styles.input, focused && styles.inputFocus, style]}
		/>
	);
}

function Field({ label, wide, ...input }: { label: string; wide?: boolean } & TextInputProps) {
	return (
		<View style={[styles.field, styles.formGridItem, wide && styles.formGridItemWide]}>
			<Text style={styles.fieldLabel}>{label}</Text>
			<Input {...input} />
		</View>
	);
}

function HealthRow({
	draft,
	addPlaceholder,
	onChange,
	onRemove,
}: {
	draft: Draft;
	addPlaceholder: string;
	onChange: (patch: Partial<Draft>) => void;
	onRemove: () => void;
}) {
	const isAdd = isBlank(draft);

	return (
		<View style={styles.hrow}>
			<View style={styles.hrowCol1}>
				<Input
					value={draft.name}
					placeholder={isAdd ? addPlaceholder : undefined}
					onChangeText={(name) => onChange({ name })}
					style={isAdd && styles.hrowAddInput}
				/>
			</View>

			<View style={styles.hrowCol2}>
				<Input
					value={draft.description}
					placeholder={t("editPatient.descriptionOptional")}
					onChangeText={(description) => onChange({ description })}
					style={isAdd && styles.hrowAddInput}
				/>
			</View>

			<View style={styles.hrowCol3}>
				<Pressable
					accessibilityRole="switch"
					accessibilityState={{ checked: draft.important }}
					onPress={() => onChange({ important: !draft.important })}
					style={[
						styles.btn,
						styles.btnSecondary,
						styles.btnSm,
						draft.important && css.flagOn,
						isAdd && styles.hrowAddToggle,
					]}
				>
					<FlagSvg color={draft.important ? colors.textAccent : colors.text} />
					<Text style={[styles.btnText, styles.btnSmText, draft.important ? css.flagTextOn : styles.btnSecondaryText]}>
						{t("generic.important")}
					</Text>
				</Pressable>
			</View>

			<View style={styles.hrowCol4}>
				{!isAdd && (
					<Pressable
						accessibilityRole="button"
						accessibilityLabel={t("editPatient.delete")}
						onPress={onRemove}
						style={({ pressed }) => [styles.iconBtn, pressed && styles.iconBtnPressed]}
					>
						<BinSvg width={20} height={20} color={colors.textMuted} />
					</Pressable>
				)}
			</View>
		</View>
	);
}


// --------------------------------------------------------------------------
// Styles
// --------------------------------------------------------------------------

const css = StyleSheet.create({
	column: { width: "100%", maxWidth: 680, alignSelf: "center" },
	cardHint: { color: colors.textAccent },
	group: { gap: 12 },
	flagOn: { borderColor: colors.accent, backgroundColor: colors.accentSoft },
	flagTextOn: { color: colors.textAccent },
	deleteRow: { alignItems: "center", justifyContent: "space-between", gap: 16 },
	deleteText: { flex: 1, flexBasis: 240, gap: 4 },
	deleteList: { gap: 6, marginTop: 12, marginBottom: 16 },
});
