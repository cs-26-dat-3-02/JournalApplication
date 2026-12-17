import { useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, View } from "react-native";
import { colors, styles } from "../../../styles";
import {
	createPatient,
	registerConsent,
	updatePatientHealthData,
	withdrawConsent,
} from "../../api/patientAdministration";
import { Card, CardBody, CardHead } from "../../components/Card";
import DateField from "../../components/DateField";
import { H1, H3 } from "../../components/HTML";
import Icon from "../../components/Icon";
import { Text } from "../../components/Text";
import { t } from "../../i18n";
import type { Id, Language } from "../../types/common";
import type {
	HealthCategory,
	HealthEntry,
	HealthEntryInput,
	Patient,
	PatientData,
	RetentionPeriod,
} from "../../types/organisation";
import {
	validateAddress,
	validateBigtext,
	validateDate,
	validateEmail,
	validateName,
	validatePhone,
} from "../../utils/validation";
import ConsentScreen from "../consent/ConsentScreen";
import {
	categories,
	collectEntries,
	type Draft,
	type Drafts,
	Field,
	HealthRow,
	Input,
	type MasterForm,
	toPatientData,
} from "./LocalHelpers";

// --------------------------------------------------------------------------
// Types
// --------------------------------------------------------------------------

export interface ExtraPatientValues {
	patient: PatientData;
	healthEntries: HealthEntry[];
}

interface CreatePatientScreenProps {
	clinicId: Id;
	clinicName?: string;
	retentionYears?: RetentionPeriod;
	onClose?: () => void;
	onCreated?: (patientId: Id) => void;
	onOpenConsent?: (
		patient: Patient,
		language: Language,
		masterData: PatientData,
		healthEntries: HealthEntryInput[],
	) => void;
}

const LANGUAGES: { code: Language; label: string }[] = [
	{ code: "da", label: "Dansk" },
	{ code: "en", label: "English" },
	{ code: "de", label: "Deutsch" },
];

// --------------------------------------------------------------------------
// Helpers
// --------------------------------------------------------------------------

const EMPTY_FORM: MasterForm = {
	firstName: "",
	lastName: "",
	dateOfBirth: "",
	phone: "",
	email: "",
	occupation: "",
	address: "",
	naturalRemedies: "",
	other: "",
};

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
 * Makes the starting health entry lists.
 *
 * @returns One empty row per category.
 */
const emptyDrafts = (): Drafts => ({
	allergy: [blank()],
	diagnosis: [blank()],
	medication: [blank()],
});

// --------------------------------------------------------------------------
// Screen
// --------------------------------------------------------------------------

/** Form for creating a new patient. */
export default function CreatePatientScreen({
	clinicId,
	clinicName = "Kliniknavn",
	retentionYears = 5,
	onClose,
	onCreated,
	onOpenConsent,
}: CreatePatientScreenProps) {
	const [form, setForm] = useState<MasterForm>(EMPTY_FORM);
	const [drafts, setDrafts] = useState<Drafts>(emptyDrafts);
	const [shortDescription, setShortDescription] = useState("");

	const [showMore, setShowMore] = useState(false);

	const [isModalOpen, setIsModalOpen] = useState(false);
	const [consentLanguage, setConsentLanguage] = useState<Language>("da");

	const [saving, setSaving] = useState(false);
	const [saveFailed, setSaveFailed] = useState(false);

	const [consentScreen, setConsentScreen] = useState(false);
	const [newPatient, setNewPatient] = useState<Patient | null>(null);

	const dateInvalid = validateDate(form.dateOfBirth) !== null;

	const canSubmit =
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
		validateBigtext(form.other) === null &&
		validateBigtext(shortDescription) === null;

	const disabled = !canSubmit || saving;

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

	/**
	 * Creates the patient. With a language it then opens the consent screen,
	 * without one it goes straight to the patient.
	 *
	 * @param language - The consent language, or `null` without consent.
	 */
	async function submit(language: Language | null) {
		if (disabled) return;

		setSaving(true);
		setSaveFailed(false);

		try {
			const created = await createPatient(
				clinicId,
				form.firstName.trim(),
				form.lastName.trim(),
				form.phone.trim(),
				shortDescription.trim(),
			);
			setNewPatient(created);
			setIsModalOpen(false);

			if (language === null) {
				if (onCreated) onCreated(created.id);
				else onClose?.();
				return;
			}

			const masterData = toPatientData(form);
			const healthEntries = collectEntries(drafts);
			if (onOpenConsent) {
				onOpenConsent(created, language, masterData, healthEntries);
			} else {
				setConsentScreen(true);
			}
		} catch {
			setSaveFailed(true);
		} finally {
			setSaving(false);
		}
	}

	if (consentScreen && newPatient) {
		const masterData = toPatientData(form);
		const healthEntries = collectEntries(drafts);
		return (
			<ConsentScreen
				patientId={newPatient.id}
				patientFirstName={newPatient.firstName}
				patientFullName={`${newPatient.firstName} ${newPatient.lastName}`.trim()}
				clinicName={clinicName}
				retentionYears={retentionYears}
				initialLanguage={consentLanguage}
				patientData={masterData}
				onSubmitConsent={async (signature, lang, wording) => {
					await registerConsent(
						newPatient.id,
						signature,
						lang,
						wording,
						masterData,
					);
					if (healthEntries.length > 0) {
						await updatePatientHealthData(newPatient.id, healthEntries);
					}
				}}
				onDeclineConsent={async () => {
					await withdrawConsent(newPatient.id);
				}}
				onComplete={(outcome) => {
					setConsentScreen(false);
					if (outcome === "accepted") {
						if (onCreated) onCreated(newPatient.id);
						else onClose?.();
					} else {
						onClose?.();
					}
				}}
			/>
		);
	}

	return (
		<View style={styles.screen}>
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
								{t("createPatient.back")}
							</Text>
						</Pressable>

						<H1>{t("createPatient.title")}</H1>
						<Text style={[styles.pageSub, styles.small]}>
							{t("createPatient.subtitle")}
						</Text>
					</View>

					{/* Master data */}
					<Card>
						<CardHead>
							<H3>{t("createPatient.masterFormTitle")}</H3>
							<Text style={[styles.xs, css.cardHint]}>
								{t("createPatient.masterFormHint")}
							</Text>
						</CardHead>

						<CardBody>
							<View style={styles.stack}>
								<View style={styles.formGrid}>
									<Field
										label={t("createPatient.firstName")}
										value={form.firstName}
										onChangeText={set("firstName")}
										validateFunc={validateName}
									/>
									<Field
										label={t("createPatient.lastName")}
										value={form.lastName}
										onChangeText={set("lastName")}
										validateFunc={validateName}
									/>
									<Field
										label={t("createPatient.phone")}
										value={form.phone}
										onChangeText={set("phone")}
										keyboardType="phone-pad"
										validateFunc={validatePhone}
									/>
								</View>

								<View style={styles.field}>
									<Text style={styles.fieldLabel}>
										{t("createPatient.description")}
									</Text>
									<Input
										multiline
										value={shortDescription}
										onChangeText={setShortDescription}
										style={styles.textarea}
										validateFunc={validateBigtext}
									/>
									<Text style={styles.fieldHint}>
										{t("createPatient.descriptionHint")}
									</Text>
								</View>
							</View>
						</CardBody>
					</Card>

					{/* Optional cave data */}
					<Card style={css.dashedCard}>
						<CardHead style={css.dashedHead}>
							<H3>{t("createPatient.healthForm")}</H3>

							<View style={[styles.chip, styles.chipActive]}>
								<Icon name="lock" size={15} color={colors.textAccent} />
								<Text style={[styles.chipText, styles.chipActiveText]}>
									{t("createPatient.healthFormBadge")}
								</Text>
							</View>
						</CardHead>

						<CardBody>
							{showMore ? (
								<View style={styles.stack}>
									<View style={styles.formGrid}>
										<DateField
											dashed
											label={t("createPatient.birthDate")}
											value={form.dateOfBirth}
											onChangeText={set("dateOfBirth")}
											validateFunc={validateDate}
										/>
										<Field
											dashed
											label={t("createPatient.email")}
											value={form.email}
											onChangeText={set("email")}
											keyboardType="email-address"
											autoCapitalize="none"
											placeholder={t("createPatient.optional")}
											validateFunc={validateEmail}
										/>
										<Field
											dashed
											label={t("createPatient.address")}
											value={form.address}
											onChangeText={set("address")}
											placeholder={t("createPatient.optional")}
											validateFunc={validateAddress}
										/>
										<Field
											dashed
											label={t("createPatient.occupation")}
											value={form.occupation}
											onChangeText={set("occupation")}
											placeholder={t("createPatient.optional")}
											validateFunc={validateName}
										/>
									</View>

									{categories().map(
										({ category, label, addPlaceholder, icon }) => (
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
													{t("createPatient.newRowHint")}
												</Text>
											</View>
										),
									)}

									<View style={styles.formGrid}>
										<Field
											dashed
											label={t("createPatient.naturalMedication")}
											value={form.naturalRemedies}
											onChangeText={set("naturalRemedies")}
											placeholder={t("createPatient.optional")}
											validateFunc={validateBigtext}
										/>
										<Field
											dashed
											label={t("createPatient.other")}
											value={form.other}
											onChangeText={set("other")}
											placeholder={t("createPatient.optional")}
											validateFunc={validateBigtext}
										/>
									</View>
								</View>
							) : (
								<View style={[styles.row, css.consentRow]}>
									<Text style={[styles.text, styles.muted, css.consentText]}>
										{t("createPatient.healthFormDisclaimer")}
									</Text>

									<Pressable
										accessibilityRole="button"
										onPress={() => setShowMore(true)}
										style={({ pressed }) => [
											styles.btn,
											styles.btnSecondary,
											pressed && styles.btnSecondaryPressed,
										]}
									>
										<Icon name="edit" size={25} color={colors.textStrong} />
										<Text style={[styles.btnText, styles.btnSecondaryText]}>
											{t("createPatient.fillNow")}
										</Text>
									</Pressable>
								</View>
							)}
						</CardBody>
					</Card>

					<View style={styles.notice}>
						<Icon name="info" size={20} color={colors.textWarning} />
						<Text style={styles.noticeText}>
							{t("createPatient.savingDisclaimer")}
						</Text>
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
							{t("createPatient.cancel")}
						</Text>
					</Pressable>

					<View style={styles.spacer} />

					{dateInvalid ? (
						<Text style={styles.actionbarHint}>
							{t("createPatient.invalidDate")}
						</Text>
					) : (
						saveFailed &&
						!isModalOpen && (
							<Text style={styles.actionbarHint}>
								{t("createPatient.saveError")}
							</Text>
						)
					)}

					<Pressable
						accessibilityRole="button"
						disabled={disabled}
						onPress={() => submit(null)}
						style={({ pressed }) => [
							styles.btn,
							styles.btnSecondary,
							pressed && styles.btnSecondaryPressed,
							disabled && styles.btnDisabled,
						]}
					>
						<Text style={[styles.btnText, styles.btnSecondaryText]}>
							{t("createPatient.saveWithoutConsent")}
						</Text>
					</Pressable>

					<Pressable
						accessibilityRole="button"
						disabled={disabled}
						onPress={() => setIsModalOpen(true)}
						style={({ pressed }) => [
							styles.btn,
							styles.btnPrimary,
							pressed && styles.btnPrimaryPressed,
							disabled && styles.btnDisabled,
						]}
					>
						<Icon name="phone" size={25} color={colors.textInverse} />
						<Text style={[styles.btnText, styles.btnPrimaryText]}>
							{t("createPatient.saveAndRequestConsent")}
						</Text>
					</Pressable>
				</View>
			</View>

			{/* Modal */}
			<Modal
				transparent
				animationType="fade"
				visible={isModalOpen}
				onRequestClose={() => setIsModalOpen(false)}
			>
				<View style={styles.dialog}>
					<View style={styles.dialogPanel}>
						<Pressable
							accessibilityRole="button"
							accessibilityLabel={t("createPatient.cancel")}
							onPress={() => setIsModalOpen(false)}
							style={({ pressed }) => [
								styles.iconBtn,
								styles.dialogClose,
								pressed && styles.iconBtnPressed,
							]}
						>
							<Icon name="x" size={25} color={colors.textStrong} />
						</Pressable>

						<View style={styles.iconHero}>
							<Icon name="phone" size={25} color={colors.textWarning} />
						</View>

						<Text style={[styles.h2, styles.dialogTitle]}>
							{t("createPatientModal.consentDialogTitle")}
						</Text>
						<Text style={[styles.text, styles.muted]}>
							{t("createPatientModal.consentDialogText")}
						</Text>

						<View style={css.language}>
							<Text style={styles.fieldLabel}>
								{t("createPatientModal.consentLanguage")}
							</Text>

							<View style={[styles.seg, css.seg]}>
								{LANGUAGES.map(({ code, label }) => {
									const on = code === consentLanguage;

									return (
										<Pressable
											key={code}
											accessibilityRole="radio"
											accessibilityState={{ selected: on }}
											onPress={() => setConsentLanguage(code)}
											style={[
												styles.segItem,
												css.segItem,
												on && styles.segItemOn,
											]}
										>
											<Text style={[styles.segText, on && styles.segTextOn]}>
												{label}
											</Text>
										</Pressable>
									);
								})}
							</View>

							<Text style={styles.fieldHint}>
								{t("createPatientModal.consentUnlockHint")}
							</Text>
						</View>

						{saveFailed && (
							<Text style={styles.fieldHint}>
								{t("createPatient.saveError")}
							</Text>
						)}

						<View style={styles.dialogActions}>
							<Pressable
								accessibilityRole="button"
								onPress={() => setIsModalOpen(false)}
								style={({ pressed }) => [
									styles.btn,
									styles.btnSecondary,
									pressed && styles.btnSecondaryPressed,
								]}
							>
								<Text style={[styles.btnText, styles.btnSecondaryText]}>
									{t("createPatientModal.cancel")}
								</Text>
							</Pressable>

							<Pressable
								accessibilityRole="button"
								disabled={saving}
								onPress={() => submit(consentLanguage)}
								style={({ pressed }) => [
									styles.btn,
									styles.btnPrimary,
									pressed && styles.btnPrimaryPressed,
									saving && styles.btnDisabled,
								]}
							>
								<Icon name="lock" size={25} color={styles.btnDarkText.color} />
								<Text style={[styles.btnText, styles.btnPrimaryText]}>
									{t("createPatientModal.consentLockAndShow")}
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
	cardHint: { color: colors.textMuted },
	dashedCard: {
		borderStyle: "dashed",
		borderColor: colors.borderWarning,
		backgroundColor: colors.background,
	},
	dashedHead: { borderStyle: "dashed" },
	consentRow: {
		alignItems: "center",
		justifyContent: "space-between",
		gap: 16,
	},
	consentText: { flex: 1, flexBasis: 240 },
	group: { gap: 12 },
	language: { gap: 8, marginTop: 20 },
	seg: { alignSelf: "stretch" },
	segItem: { flex: 1, justifyContent: "center" },
});
