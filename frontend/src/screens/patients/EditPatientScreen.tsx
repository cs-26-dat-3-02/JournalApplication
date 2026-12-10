import { useCallback, useEffect, useState } from "react";
import {
	ActivityIndicator,
	Modal,
	Pressable,
	ScrollView,
	StyleSheet,
	Text,
	View,
} from "react-native";
import { colors, styles } from "../../../styles";
import {
	deletePatient,
	getPatientOverview,
	updateMasterData,
	updatePatientHealthData,
} from "../../api/patientAdministration";
import AppHeader from "../../components/AppHeader";
import { Card, CardBody, CardHead } from "../../components/Card";
import { H1, H3 } from "../../components/HTML";
import Icon from "../../components/Icon";
import { t } from "../../i18n";
import type { Id } from "../../types/common";
import type { JournalNote } from "../../types/journal";
import type {
	HealthCategory,
	HealthEntry,
	Patient,
	PatientOverview,
} from "../../types/organisation";
import { formatDate } from "../../utils/format";
import {
	validateAddress,
	validateBigtext,
	validateDate,
	validateEmail,
	validateName,
	validatePhone,
} from "../../utils/validation";
import {
	CATEGORIES,
	collectEntries,
	type Draft,
	type Drafts,
	Field,
	HealthRow,
	type MasterForm,
	toPatientData,
} from "./LocalHelpers";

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
	patientId: Id;
	patient?: PatientOverview | undefined;
	onClose?: () => void;
	onDeleted?: () => void;
}

// --------------------------------------------------------------------------
// Helpers
// --------------------------------------------------------------------------

/**
 * Fills the form from a patient.
 *
 * @param p - The patient.
 * @returns The form values.
 */
function toMasterForm(p: Patient): MasterForm {
	return {
		firstName: p.firstName,
		lastName: p.lastName,
		dateOfBirth: p.dateOfBirth ? formatDate(p.dateOfBirth) : "",
		phone: p.phone,
		email: p.email,
		occupation: p.occupation,
		address: p.address,
		naturalRemedies: p.naturalRemedies,
		other: p.other,
	};
}

/**
 * Checks if two values are the same, by comparing their JSON.
 *
 * @param a - The first value.
 * @param b - The second value.
 * @returns `true` if they are the same.
 */
const sameJson = (a: unknown, b: unknown) =>
	JSON.stringify(a) === JSON.stringify(b);

/**
 * Counts what gets deleted with the patient.
 *
 * @param journalHistory - The patient's notes, or `null`.
 * @returns The number of notes, corrections, images and findings.
 */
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

let nextKey = 0;
/**
 * Makes an empty health entry row.
 *
 * @returns An empty row with a new `key`.
 */
const blank = (): Draft => ({
	key: `new-${nextKey++}`,
	name: "",
	description: "",
	important: false,
});

/**
 * Checks if a health entry row is empty.
 *
 * @param d - The row.
 * @returns `true` if it has no name and no description.
 */
const isBlank = (d: Draft) => d.name === "" && d.description === "";

/**
 * Turns health entries into rows per category.
 *
 * @param entries - The health entries.
 * @returns The rows, with an empty row at the end of each list.
 */
function toDrafts(entries: HealthEntry[]): Drafts {
	/**
	 * Makes the rows for one category.
	 *
	 * @param category - The category.
	 * @returns The rows, plus an empty row.
	 */
	const forCategory = (category: HealthCategory): Draft[] => [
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

type TranslationKey = Parameters<typeof t>[0];

/**
 * Translates a count, picking singular or plural.
 *
 * @param key - The key without `_one` / `_plural`.
 * @param n - The count.
 * @returns The text.
 */
const plural = (key: string, n: number) =>
	t(`${key}_${n === 1 ? "one" : "plural"}` as TranslationKey, { count: n });

// --------------------------------------------------------------------------
// Screen
// --------------------------------------------------------------------------

/** Screen for editing a patient. Loads the patient if it was not passed in. */
export default function EditPatientScreen({
	patientId,
	patient,
	onClose,
	onDeleted,
}: EditPatientScreenProps) {
	const [patientOw, setActualPatientData] = useState<
		PatientOverview | undefined
	>(patient);
	const [error, setError] = useState(false);

	/** Loads the patient. */
	const load = useCallback(async () => {
		try {
			setActualPatientData(await getPatientOverview(patientId));
		} catch {
			setError(true);
		}
	}, [patientId]);

	useEffect(() => {
		// We reuse from PatientOverviewScreen, if possible
		if (!patientOw) load();
	}, [patientOw, load]);

	if (error) {
		return (
			<View style={[styles.screen, styles.page]}>
				<Text style={[styles.text, styles.muted]}>
					{t("patientOverview.loadError")}
				</Text>
			</View>
		);
	}

	if (!patientOw) {
		return (
			<View style={[styles.screen, styles.page]}>
				<ActivityIndicator color={colors.accent} />
			</View>
		);
	}

	return (
		<EditPatientContent
			patientId={patientId}
			patient={patientOw.patient}
			journalHistory={patientOw.journalHistory}
			onClose={onClose}
			onDeleted={onDeleted ?? onClose}
		/>
	);
}

// --------------------------------------------------------------------------
// Form
// --------------------------------------------------------------------------

/** The edit form, with save and delete. */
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
	const [drafts, setDrafts] = useState<Drafts>(() =>
		toDrafts(patient.healthEntries),
	);

	const [saving, setSaving] = useState(false);
	const [saveFailed, setSaveFailed] = useState(false);

	const [confirmDelete, setConfirmDelete] = useState(false);
	const [deleting, setDeleting] = useState(false);
	const [deleteFailed, setDeleteFailed] = useState(false);
	const [requestedByPatient, setRequestedByPatient] = useState(false);

	const summary = getDeletionSummary(journalHistory);

	const canSave =
		form.firstName.trim() !== "" &&
		form.lastName.trim() !== "" &&
		form.phone.trim() !== "" &&
		validateName(form.firstName) === null &&
		validateName(form.lastName) === null &&
		validatePhone(form.phone) === null &&
		validateDate(form.dateOfBirth) === null &&
		validateEmail(form.email) === null &&
		validateAddress(form.address) === null &&
		validateName(form.occupation) === null &&
		validateBigtext(form.naturalRemedies) === null &&
		validateBigtext(form.other) === null;

	const disabled = !canSave || saving;

	/**
	 * Makes an `onChangeText` handler for one form field.
	 *
	 * @param key - The field.
	 * @returns A handler that sets the field.
	 */
	const set = (key: keyof MasterForm) => (value: string) =>
		setForm((f) => ({ ...f, [key]: value }));

	/**
	 * Updates a health entry row, and adds a new empty row when the last one is filled in.
	 *
	 * @param category - The row's category.
	 * @param key - The row's `key`.
	 * @param patch - The changes.
	 */
	function updateDraft(
		category: HealthCategory,
		key: string,
		patch: Partial<Draft>,
	) {
		setDrafts((prev) => {
			const list = prev[category].map((d) =>
				d.key === key ? { ...d, ...patch } : d,
			);
			if (!isBlank(list[list.length - 1])) list.push(blank());
			return { ...prev, [category]: list };
		});
	}

	/**
	 * Removes a health entry row.
	 *
	 * @param category - The row's category.
	 * @param key - The row's `key`.
	 */
	function removeDraft(category: HealthCategory, key: string) {
		setDrafts((prev) => ({
			...prev,
			[category]: prev[category].filter((d) => d.key !== key),
		}));
	}

	/** Saves what changed and closes the screen. */
	async function handleSave() {
		setSaving(true);
		setSaveFailed(false);

		try {
			const master = toPatientData(form);
			const health = collectEntries(drafts);

			if (!sameJson(master, initial.master))
				await updateMasterData(patientId, master);
			if (!sameJson(health, initial.health))
				await updatePatientHealthData(patientId, health);

			onClose?.();
		} catch {
			setSaveFailed(true);
		} finally {
			setSaving(false);
		}
	}

	/** Deletes the patient. */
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
			<AppHeader
				clinicName="PlaceHodler"
				firstName="So"
				lastName="Young"
				userRole="fcp"
				onHomePress={() => {
					/* Navigate to Home */
				}}
				onSettingsPress={() => {
					/* Navigate to Settings */
				}}
				onMenuSelect={(_e) => {
					/* Navigate to 'e'' */
				}}
			/>

			<ScrollView contentContainerStyle={styles.page}>
				<View style={[styles.stack, css.column]}>
					<View>
						<Pressable
							accessibilityRole="button"
							onPress={onClose}
							style={styles.hlabel}
						>
							<Icon name="left" size={20} color={colors.textAccent} />
							<Text style={[styles.linkBtn, styles.xs]}>
								{patient.firstName} {patient.lastName}
							</Text>
						</Pressable>

						<H1>{t("editPatient.title")}</H1>
						<Text style={[styles.pageSub, styles.small]}>
							{t("editPatient.subtitle")}
						</Text>
					</View>

					{/* Masterdata */}
					<Card>
						<CardHead>
							<H3>{t("editPatient.mastertdata")}</H3>
							<Text style={[styles.xs, css.cardHint]}>
								{t("editPatient.mastertdataHint")}
							</Text>
						</CardHead>

						<CardBody>
							<View style={styles.formGrid}>
								<Field
									label={t("editPatient.firstName")}
									value={form.firstName}
									onChangeText={set("firstName")}
									placeholder={t("editPatient.optional")}
									validateFunc={validateName}
								/>
								<Field
									label={t("editPatient.lastName")}
									value={form.lastName}
									onChangeText={set("lastName")}
									placeholder={t("editPatient.optional")}
									validateFunc={validateName}
								/>
								<Field
									label={t("editPatient.birthDate")}
									value={form.dateOfBirth}
									onChangeText={set("dateOfBirth")}
									placeholder={t("editPatient.optional")}
									validateFunc={validateDate}
								/>
								<Field
									label={t("editPatient.phone")}
									value={form.phone}
									onChangeText={set("phone")}
									keyboardType="phone-pad"
									placeholder={t("editPatient.optional")}
									validateFunc={validatePhone}
								/>
								<Field
									label={t("editPatient.email")}
									value={form.email}
									onChangeText={set("email")}
									keyboardType="email-address"
									autoCapitalize="none"
									placeholder={t("editPatient.optional")}
									validateFunc={validateEmail}
								/>
								<Field
									label={t("editPatient.occupation")}
									value={form.occupation}
									onChangeText={set("occupation")}
									placeholder={t("editPatient.optional")}
									validateFunc={validateName}
								/>
								<Field
									wide
									label={t("editPatient.address")}
									value={form.address}
									onChangeText={set("address")}
									placeholder={t("editPatient.optional")}
									validateFunc={validateAddress}
								/>
							</View>
						</CardBody>
					</Card>

					{/* Healthdata */}
					<Card>
						<CardHead>
							<H3>{t("editPatient.healthdata")}</H3>
							<Text style={[styles.xs, css.cardHint]}>
								{t("editPatient.healthdataHint")}
							</Text>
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
													onChange={(patch) =>
														updateDraft(category, draft.key, patch)
													}
													onRemove={() => removeDraft(category, draft.key)}
												/>
											))}
										</View>

										<Text style={styles.fieldHint}>
											{t("editPatient.newRowHint")}
										</Text>
									</View>
								))}

								<View style={styles.formGrid}>
									<Field
										label={t("editPatient.naturalMedication")}
										value={form.naturalRemedies}
										onChangeText={set("naturalRemedies")}
										placeholder={t("editPatient.optional")}
										validateFunc={validateBigtext}
									/>
									<Field
										label={t("editPatient.other")}
										value={form.other}
										onChangeText={set("other")}
										placeholder={t("editPatient.optional")}
										validateFunc={validateBigtext}
									/>
								</View>
							</View>
						</CardBody>
					</Card>

					{/* Delete patient */}
					<View
						style={[styles.card, styles.cardPad, styles.row, css.deleteRow]}
					>
						<View style={css.deleteText}>
							<H3>{t("editPatient.deletionTitle")}</H3>
							<Text style={[styles.xs, styles.muted]}>
								{t("editPatient.deletionDescription")}
							</Text>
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
							<Icon name="bin" size={25} color={colors.textStrong} />
							<Text
								style={[
									styles.btnText,
									styles.btnSmText,
									styles.btnSecondaryText,
								]}
							>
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
						style={({ pressed }) => [
							styles.btn,
							styles.btnGhost,
							pressed && styles.btnGhostPressed,
						]}
					>
						<Text style={[styles.btnText, styles.btnGhostText]}>
							{t("editPatient.cancel")}
						</Text>
					</Pressable>

					<View style={styles.spacer} />

					{saveFailed && (
						<Text style={styles.actionbarHint}>
							{t("editPatient.saveError")}
						</Text>
					)}

					<Pressable
						accessibilityRole="button"
						disabled={disabled}
						onPress={handleSave}
						style={({ pressed }) => [
							styles.btn,
							styles.btnPrimary,
							pressed && styles.btnPrimaryPressed,
							saving && styles.btnDisabled,
						]}
					>
						<Icon name="check" size={30} color={styles.btnPrimaryText.color} />

						<Text style={[styles.btnText, styles.btnPrimaryText]}>
							{t("editPatient.save")}
						</Text>
					</Pressable>
				</View>
			</View>

			{/* Confirm deletion */}
			<Modal
				transparent
				animationType="fade"
				visible={confirmDelete}
				onRequestClose={() => setConfirmDelete(false)}
			>
				<View style={styles.dialog}>
					<View style={styles.dialogPanel}>
						<Pressable
							accessibilityRole="button"
							accessibilityLabel={t("editPatient.cancel")}
							onPress={() => setConfirmDelete(false)}
							style={({ pressed }) => [
								styles.iconBtn,
								styles.dialogClose,
								pressed && styles.iconBtnPressed,
							]}
						>
							<Icon name="x" size={25} color={colors.textStrong} />
						</Pressable>

						<View style={styles.iconHero}>
							<Icon name="alert" size={25} color={colors.textWarning} />
						</View>

						<Text style={[styles.h2, styles.dialogTitle]}>
							{t("editPatient.deletionConfirmTitle", {
								name: `${patient.firstName} ${patient.lastName}`,
							})}
						</Text>
						<Text style={[styles.text, styles.muted]}>
							{t("editPatient.deletionConfirmIntro")}
						</Text>

						<View style={css.deleteList}>
							<Text style={[styles.text, styles.small]}>
								• {t("editPatient.deleteListMaster")}
							</Text>
							<Text style={[styles.text, styles.small]}>
								•{" "}
								{t("editPatient.deleteListJournal", {
									notes: plural("editPatient.noteCount", summary.notes),
									corrections: plural(
										"editPatient.correctionCount",
										summary.corrections,
									),
								})}
							</Text>
							<Text style={[styles.text, styles.small]}>
								•{" "}
								{t("editPatient.deleteListMedia", {
									images: plural("editPatient.imageCount", summary.images),
									findings: plural(
										"editPatient.findingCount",
										summary.findings,
									),
								})}
							</Text>
						</View>

						<Pressable
							accessibilityRole="checkbox"
							accessibilityState={{ checked: requestedByPatient }}
							onPress={() => setRequestedByPatient(!requestedByPatient)}
							style={styles.check}
						>
							<View
								style={[
									styles.checkBox,
									requestedByPatient && styles.checkBoxOn,
								]}
							>
								{requestedByPatient && (
									<Icon name="check" size={30} color={colors.textInverse} />
								)}
							</View>
							<Text style={styles.checkText}>
								{t("editPatient.deletionRequestedByPatient")}
							</Text>
						</Pressable>

						{deleteFailed && (
							<Text style={styles.fieldHint}>
								{t("editPatient.deletionError")}
							</Text>
						)}

						<View style={styles.dialogActions}>
							<Pressable
								accessibilityRole="button"
								onPress={() => setConfirmDelete(false)}
								style={({ pressed }) => [
									styles.btn,
									styles.btnSecondary,
									pressed && styles.btnSecondaryPressed,
								]}
							>
								<Text style={[styles.btnText, styles.btnSecondaryText]}>
									{t("editPatient.cancel")}
								</Text>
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
								<Icon name="bin" size={25} color={styles.btnDarkText.color} />
								<Text style={[styles.btnText, styles.btnDarkText]}>
									{t("editPatient.deleteConfirm")}
								</Text>
							</Pressable>
						</View>
					</View>
				</View>
			</Modal>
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
