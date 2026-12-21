import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { colors, styles } from "../../styles";
import { getPreferences, setPreferences } from "../api/profileAdministration";
import { useAuth } from "../auth/AuthContext";
import { type TextKey, t, tn } from "../i18n";
import type { Language } from "../types/common";
import type { Preferences, TextSize } from "../types/organisation";
import { Card, CardBody, CardHead } from "./Card";
import Dropdown from "./Dropdown";
import { SaveButton } from "./ProfileInformation";
import Seg from "./Seg";
import { Text } from "./Text";

const languages: readonly Language[] = ["da", "en", "de"];
const textSizes: readonly TextSize[] = ["normal", "large", "extraLarge"];
const lockTimes: readonly number[] = [1, 5, 10, 15, 30, 60, 120];

/** The user's choice of language, text size and lock time. They apply when they are saved. */
export default function ProfilePreferences() {
	const auth = useAuth();
	const [form, setForm] = useState<Preferences | null>(auth.preferences);
	const [saving, setSaving] = useState(false);
	const [error, setError] = useState<TextKey | null>(null);
	const [saved, setSaved] = useState(false);

	useEffect(() => {
		let active = true;
		getPreferences()
			.then((current) => {
				if (active) setForm(current);
			})
			.catch(() => {
				if (active) setError("preferences.loadError");
			});
		return () => {
			active = false;
		};
	}, []);

	function change(part: Partial<Preferences>) {
		setForm((previous) => previous && { ...previous, ...part });
		setError(null);
		setSaved(false);
	}

	async function save() {
		if (!form || saving) return;
		setError(null);
		setSaved(false);
		setSaving(true);
		try {
			await setPreferences(form);
			auth.setPreferences(form);
			setSaved(true);
		} catch {
			setError("preferences.saveError");
		} finally {
			setSaving(false);
		}
	}

	// A time registered with the user, e.g. 20 minutes, may not be one of the usual choices.
	const times =
		form && !lockTimes.includes(form.lockAfterMinutes)
			? [...lockTimes, form.lockAfterMinutes].sort((a, b) => a - b)
			: lockTimes;

	return (
		<Card>
			<CardHead>
				<Text style={styles.h3}>{t("header.menu.preferences")}</Text>
			</CardHead>

			<CardBody>
				{form && (
					<View style={localStyles.fields}>
						<View style={styles.field}>
							<Text style={styles.fieldLabel}>{t("header.menu.language")}</Text>
							<Dropdown
								options={languages.map((code) => ({
									value: code,
									label: t("language.selfName", {}, code),
								}))}
								value={form.language}
								onChange={(language) => change({ language })}
								accessibilityLabel={t("header.menu.language")}
							/>
						</View>

						<View style={styles.field}>
							<Text style={styles.fieldLabel}>{t("preferences.textSize")}</Text>
							<Seg
								options={textSizes}
								label={(size) => t(`preferences.textSize.${size}`)}
								value={form.textSize}
								onChange={(textSize) => change({ textSize })}
							/>
						</View>

						<View style={styles.field}>
							<Text style={styles.fieldLabel}>
								{t("preferences.lockAfter")}
							</Text>
							<Dropdown
								options={times.map((minutes) => ({
									value: String(minutes),
									label: tn("preferences.minutes", minutes),
								}))}
								value={String(form.lockAfterMinutes)}
								onChange={(minutes) =>
									change({ lockAfterMinutes: Number(minutes) })
								}
								accessibilityLabel={t("preferences.lockAfter")}
							/>
							<Text style={styles.fieldHint}>{t("preferences.lockHint")}</Text>
						</View>
					</View>
				)}

				{error && (
					<Text style={[styles.text, styles.fieldError]}>{t(error)}</Text>
				)}

				{saved && (
					<Text style={[styles.text, localStyles.success]}>
						{t("preferences.saved")}
					</Text>
				)}

				{form && (
					<View style={localStyles.actions}>
						<SaveButton
							loading={saving}
							onPress={save}
							label={t("profile.save")}
						/>
					</View>
				)}
			</CardBody>
		</Card>
	);
}

const localStyles = StyleSheet.create({
	fields: {
		gap: 24,
	},

	actions: {
		flexDirection: "row",
		justifyContent: "flex-end",
		marginTop: 24,
	},

	success: {
		color: colors.textAccent,
		marginTop: 16,
	},
});
