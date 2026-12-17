import { useState } from "react";
import { Modal, Pressable, ScrollView, View } from "react-native";
import { colors, styles } from "../../../styles";
import { ApiError } from "../../api/http";
import { createClinic } from "../../api/systemAdministration";
import Dropdown from "../../components/Dropdown";
import Icon from "../../components/Icon";
import { Text, TextInput } from "../../components/Text";
import { t } from "../../i18n";
import type { RetentionPeriod } from "../../types/organisation";

interface Props {
	onClose: () => void;
	onCreated: () => void;
}

/**
 * A text input with a label and an optional hint.
 *
 * @param props - The field's props.
 */
export function Field(props: {
	label: string;
	value: string;
	onChangeText: (text: string) => void;
	wide?: boolean;
	secure?: boolean;
	hint?: string;
}) {
	return (
		<View
			style={[
				styles.field,
				props.wide ? styles.formGridItemWide : styles.formGridItem,
			]}
		>
			<Text style={styles.fieldLabel}>{props.label}</Text>
			<TextInput
				style={styles.input}
				value={props.value}
				onChangeText={props.onChangeText}
				secureTextEntry={props.secure}
			/>
			{props.hint && <Text style={styles.fieldHint}>{props.hint}</Text>}
		</View>
	);
}

/**
 * Lists the retention periods a clinic can choose (5, 7 or 10 years) with their labels.
 *
 * @returns The options for the dropdown.
 */
export function getRetentionOptions() {
	return (["5", "7", "10"] as const).map((years) => ({
		value: years,
		label: t("createClinic.retentionOption", { count: years }),
	}));
}

/** Dialog for creating a clinic and its admin. */
export default function CreateClinicDialog({ onClose, onCreated }: Props) {
	const [name, setName] = useState("");
	const [address, setAddress] = useState("");
	const [phone, setPhone] = useState("");
	const [retention, setRetention] = useState<"5" | "7" | "10">("5");
	const [firstName, setFirstName] = useState("");
	const [lastName, setLastName] = useState("");
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [error, setError] = useState<string | null>(null);
	const [saving, setSaving] = useState(false);

	/** Creates the clinic. Shows an error if it fails. */
	async function submit() {
		setSaving(true);
		setError(null);
		try {
			await createClinic({
				name,
				address,
				phone: phone || null,
				retentionPeriod: Number(retention) as RetentionPeriod,
				adminFirstName: firstName,
				adminLastName: lastName,
				adminEmail: email,
				adminPassword: password,
			});
			onCreated();
		} catch (e) {
			if (e instanceof ApiError && e.status === 409)
				setError(t("createClinic.emailTaken"));
			else if (e instanceof ApiError && e.status === 400)
				setError(t("createClinic.invalid"));
			else setError(t("createClinic.failed"));
		} finally {
			setSaving(false);
		}
	}

	return (
		<Modal transparent animationType="fade" onRequestClose={onClose}>
			<View style={styles.dialog}>
				<ScrollView
					style={[styles.dialogPanel, styles.dialogPanelWide, { flexGrow: 0 }]}
				>
					<Pressable
						accessibilityRole="button"
						accessibilityLabel={t("createClinic.close")}
						style={[styles.iconBtn, styles.dialogClose, { zIndex: 1 }]}
						onPress={onClose}
					>
						<Icon name="x" size={20} color={colors.text} />
					</Pressable>
					<Text style={[styles.h2, styles.dialogTitle, { paddingRight: 48 }]}>
						{t("createClinic.title")}
					</Text>
					<Text style={[styles.text, styles.muted, { paddingRight: 48 }]}>
						{t("createClinic.intro")}
					</Text>

					<Text style={[styles.label, { marginTop: 24, marginBottom: 12 }]}>
						{t("createClinic.clinic")}
					</Text>
					<View style={styles.formGrid}>
						<Field
							label={t("createClinic.name")}
							value={name}
							onChangeText={setName}
							wide
						/>
						<Field
							label={t("createClinic.address")}
							value={address}
							onChangeText={setAddress}
							wide
						/>
						<Field
							label={t("createClinic.phone")}
							value={phone}
							onChangeText={setPhone}
						/>
						<View style={[styles.field, styles.formGridItem]}>
							<Text style={styles.fieldLabel}>
								{t("createClinic.retention")}
							</Text>
							<Dropdown
								options={getRetentionOptions()}
								value={retention}
								onChange={setRetention}
							/>
						</View>
					</View>

					<Text style={[styles.label, { marginTop: 24, marginBottom: 12 }]}>
						{t("createClinic.admin")}
					</Text>
					<View style={styles.formGrid}>
						<Field
							label={t("createClinic.firstName")}
							value={firstName}
							onChangeText={setFirstName}
						/>
						<Field
							label={t("createClinic.lastName")}
							value={lastName}
							onChangeText={setLastName}
						/>
						<Field
							label={t("createClinic.email")}
							value={email}
							onChangeText={setEmail}
						/>
						<Field
							label={t("createClinic.password")}
							value={password}
							onChangeText={setPassword}
							secure
							hint={t("createClinic.passwordHint")}
						/>
					</View>

					{error && <Text style={styles.fieldError}>{error}</Text>}

					<View style={styles.dialogActions}>
						<Pressable
							accessibilityRole="button"
							style={[styles.btn, styles.btnSecondary]}
							onPress={onClose}
						>
							<Text style={[styles.btnText, styles.btnSecondaryText]}>
								{t("createClinic.cancel")}
							</Text>
						</Pressable>
						<Pressable
							style={[
								styles.btn,
								styles.btnPrimary,
								saving && styles.btnDisabled,
							]}
							onPress={submit}
							accessibilityRole="button"
							disabled={saving}
						>
							<Text style={[styles.btnText, styles.btnPrimaryText]}>
								{t("createClinic.title")}
							</Text>
						</Pressable>
					</View>
				</ScrollView>
			</View>
		</Modal>
	);
}
