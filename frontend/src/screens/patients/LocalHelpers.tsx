import { useState } from "react";
import {
	Pressable,
	StyleSheet,
	Text,
	TextInput,
	type TextInputProps,
	View,
} from "react-native";
import { colors, styles } from "../../../styles";
import Icon from "../../components/Icon";
import { t } from "../../i18n";
import type {
	HealthCategory,
	HealthEntry,
	HealthEntryInput,
	PatientData,
} from "../../types/organisation";
import { validateBigtext, validateName } from "../../utils/validation";

// --------------------------------------------------------------------------
// Types
// --------------------------------------------------------------------------

export interface MasterForm {
	firstName: string;
	lastName: string;
	dateOfBirth: string;
	phone: string;
	email: string;
	occupation: string;
	address: string;
	naturalRemedies: string;
	other: string;
}

export interface Draft {
	key: string;
	id?: HealthEntry["id"];
	name: string;
	description: string;
	important: boolean;
}

export type Drafts = Record<HealthCategory, Draft[]>;

export type ValidateFuncType = (e: string) => string | null;
export type ValidateFailFuncType = () => void;

// --------------------------------------------------------------------------
// Helpers
// --------------------------------------------------------------------------

/**
 * Turns the form into patient data for the backend.
 *
 * @param f - The form values.
 * @returns The patient data.
 */
export function toPatientData(f: MasterForm): PatientData {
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

/**
 * Turns a date like `24.12.2024` into `2024-12-24`. Anything else is returned unchanged.
 *
 * @param input - The date as typed.
 * @returns The date as `yyyy-MM-dd`, or the input if it is not a date.
 */
export function toIsoDate(input: string): string {
	const m = input.trim().match(/^(\d{1,2})[.\-/](\d{1,2})[.\-/](\d{4})$/);
	if (!m) return input;
	return `${m[3]}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
}

export const CATEGORIES: {
	category: HealthCategory;
	label: string;
	addPlaceholder: string;
	icon: React.ReactNode;
}[] = [
	{
		category: "allergy",
		label: t("editPatient.allergies"),
		addPlaceholder: t("editPatient.addAllergy"),
		icon: <Icon name="alert" size={20} />,
	},
	{
		category: "diagnosis",
		label: t("patientHealthCard.diagnoses"),
		addPlaceholder: t("editPatient.addDiagnosis"),
		icon: <Icon name="dna" size={20} />,
	},
	{
		category: "medication",
		label: t("patientHealthCard.medicin"),
		addPlaceholder: t("editPatient.addMedication"),
		icon: <Icon name="pill" size={20} />,
	},
];

/**
 * Turns the rows into health entries, skipping rows without a name.
 *
 * @param drafts - The rows.
 * @returns The health entries.
 */
export function collectEntries(drafts: Drafts): HealthEntryInput[] {
	return CATEGORIES.flatMap(({ category }) =>
		drafts[category]
			.filter((d) => d.name.trim() !== "")
			.map((d) => ({
				id: d.id,
				category,
				name: d.name.trim(),
				description: d.description.trim(),
				important: d.important,
			})),
	);
}

// --------------------------------------------------------------------------
// Subcomponents
// --------------------------------------------------------------------------

/** Text input that can show a validation error below it. */
export function Input({
	style,
	dashed,
	validateFunc,
	...props
}: TextInputProps & {
	dashed?: boolean;
	validateFunc?: ValidateFuncType | null;
}) {
	const [focused, setFocused] = useState(false);
	const [error, setError] = useState<string | null>(null);

	return (
		<>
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
				onChangeText={(e) => {
					if (validateFunc) {
						setError(validateFunc(e));
					}

					if (props.onChangeText) props.onChangeText(e);
				}}
				style={[
					styles.input,
					dashed && css.dashedInput,
					focused && styles.inputFocus,
					style,
				]}
			/>
			{error != null && (
				<Text style={[styles.text, { color: colors.borderWarning }]}>
					{error}
				</Text>
			)}
		</>
	);
}

/** An `Input` with a label. */
export function Field({
	label,
	wide,
	dashed,
	validateFunc,
	...input
}: {
	label: string;
	wide?: boolean;
	dashed?: boolean;
	validateFunc?: ValidateFuncType | null;
} & TextInputProps) {
	return (
		<View
			style={[
				styles.field,
				styles.formGridItem,
				wide && styles.formGridItemWide,
			]}
		>
			<Text style={styles.fieldLabel}>{label}</Text>
			<Input dashed={dashed} {...input} validateFunc={validateFunc} />
		</View>
	);
}

/** One health entry row: name, description, important flag and delete button. */
export function HealthRow({
	draft,
	addPlaceholder,
	onChange,
	onRemove,
}: {
	draft: Draft;
	addPlaceholder: string;
	onChange: (patch: Partial<Draft>) => void;
	onRemove: () => void;
	onValidationFail?: ValidateFailFuncType;
}) {
	const isAdd = draft.name === "" && draft.description === "";

	return (
		<View style={styles.hrow}>
			<View style={styles.hrowCol1}>
				<Input
					dashed
					value={draft.name}
					placeholder={isAdd ? addPlaceholder : undefined}
					onChangeText={(name) => onChange({ name })}
					validateFunc={validateName}
				/>
			</View>

			<View style={styles.hrowCol2}>
				<Input
					dashed
					value={draft.description}
					placeholder={t("editPatient.descriptionOptional")}
					onChangeText={(description) => onChange({ description })}
					validateFunc={validateBigtext}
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
					<Icon
						name="flag"
						size={25}
						color={draft.important ? colors.textAccent : colors.text}
					/>
					<Text
						style={[
							styles.btnText,
							styles.btnSmText,
							draft.important ? css.flagTextOn : styles.btnSecondaryText,
						]}
					>
						{t("createPatient.important")}
					</Text>
				</Pressable>
			</View>

			<View style={styles.hrowCol4}>
				{!isAdd && (
					<Pressable
						accessibilityRole="button"
						accessibilityLabel={t("editPatient.delete")}
						onPress={onRemove}
						style={({ pressed }) => [
							styles.iconBtn,
							pressed && styles.iconBtnPressed,
						]}
					>
						<Icon name="x" size={25} color={colors.textMuted} />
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
	dashedInput: { borderStyle: "dashed", borderColor: colors.borderWarning },
	flagOn: { borderColor: colors.accent, backgroundColor: colors.accentSoft },
	flagTextOn: { color: colors.textAccent },
});
