import { useState } from "react";
import { Modal, Pressable, ScrollView, View } from "react-native";
import { colors, styles } from "../../../styles";
import { ApiError } from "../../api/http";
import { deactivateClinic, editClinic } from "../../api/systemAdministration";
import Dropdown from "../../components/Dropdown";
import Icon from "../../components/Icon";
import { Text } from "../../components/Text";
import { t } from "../../i18n";
import type { ClinicListItem, RetentionPeriod } from "../../types/organisation";
import { Field, getRetentionOptions } from "./CreateClinicDialog";

interface Props {
	clinic: ClinicListItem;
	onClose: () => void;
	onSaved: () => void;
	onDeactivated: () => void;
}

/** Dialog for editing or deactivating a clinic. */
export default function EditClinicDialog({
	clinic,
	onClose,
	onSaved,
	onDeactivated,
}: Props) {
	const [name, setName] = useState(clinic.name);
	const [address, setAddress] = useState(clinic.address);
	const [phone, setPhone] = useState(clinic.phone ?? "");
	const [retention, setRetention] = useState(
		String(clinic.retentionPeriod) as "5" | "7" | "10",
	);
	const [confirming, setConfirming] = useState(false);
	const [error, setError] = useState<string | null>(null);
	const [saving, setSaving] = useState(false);

	/** Saves the clinic. Shows an error if it fails. */
	async function save() {
		setSaving(true);
		setError(null);
		try {
			await editClinic(clinic.id, {
				name,
				address,
				phone: phone || null,
				retentionPeriod: Number(retention) as RetentionPeriod,
			});
			onSaved();
		} catch (e) {
			setError(
				e instanceof ApiError && e.status === 400
					? t("createClinic.invalid")
					: t("editClinic.failed"),
			);
		} finally {
			setSaving(false);
		}
	}

	/**
	 * Deactivates the clinic. The first press only asks for confirmation, since it
	 * cannot be undone for now.
	 */
	async function deactivate() {
		if (!confirming) {
			setConfirming(true);
			return;
		}
		setSaving(true);
		try {
			await deactivateClinic(clinic.id);
			onDeactivated();
		} catch {
			setError(t("editClinic.failed"));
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
						{t("editClinic.title")}
					</Text>

					<View style={[styles.formGrid, { marginTop: 16 }]}>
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

					{error && <Text style={styles.fieldError}>{error}</Text>}

					<View style={styles.dialogActions}>
						{clinic.state !== "deactivated" && (
							<Pressable
								style={[styles.btn, styles.btnGhost, { marginRight: "auto" }]}
								onPress={deactivate}
								accessibilityRole="button"
								disabled={saving}
							>
								<Text style={[styles.btnText, styles.btnGhostText]}>
									{confirming
										? t("editClinic.confirmDeactivate")
										: t("editClinic.deactivate")}
								</Text>
							</Pressable>
						)}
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
							onPress={save}
							accessibilityRole="button"
							disabled={saving}
						>
							<Text style={[styles.btnText, styles.btnPrimaryText]}>
								{t("editClinic.save")}
							</Text>
						</Pressable>
					</View>
				</ScrollView>
			</View>
		</Modal>
	);
}
