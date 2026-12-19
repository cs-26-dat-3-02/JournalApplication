import { useEffect, useState } from "react";
import { Modal, Pressable, View } from "react-native";
import { colors, styles } from "../../styles";
import { getMe, setOnLockScreen, unlock } from "../api/accessControl";
import { ApiError } from "../api/http";
import { useAuth } from "../auth/AuthContext";
import { useIdleLock } from "../auth/idleLock";
import { t, useLanguage } from "../i18n";
import { Text, TextInput } from "./Text";

/**
 * Shows the lock screen when the session is locked and asks for the password. It also locks the
 * session when the user has been idle for the time in their preferences.
 */
export function LockScreenManager() {
	useLanguage();
	const { me, setMe, preferences } = useAuth();
	const [locked, setLocked] = useState(false);
	const [password, setPassword] = useState("");
	const [error, setError] = useState<string | null>(null);
	const [submitting, setSubmitting] = useState(false);
	const [focused, setFocused] = useState(false);
	useIdleLock(
		me && preferences && !locked ? preferences.lockAfterMinutes : null,
	);

	useEffect(() => {
		setOnLockScreen(() => {
			setPassword("");
			setError(null);
			setFocused(false);
			setLocked(true);
		});
		return () => setOnLockScreen(null);
	}, []);

	/** Tries to unlock with the typed password and shows an error if it fails. */
	async function handleUnlock() {
		if (!password.trim() || submitting) return;
		setSubmitting(true);
		setError(null);
		try {
			await unlock(password);
			if (!me) {
				const user = await getMe().catch(() => null);
				if (user) setMe(user);
			}
			setPassword("");
			setLocked(false);
		} catch (err) {
			if (
				err instanceof ApiError &&
				(err.status === 400 || err.status === 401 || err.status === 403)
			) {
				setError(t("lock.wrongPassword"));
			} else {
				setError(t("lock.unlockFailed"));
			}
		} finally {
			setSubmitting(false);
		}
	}

	return (
		<Modal
			visible={locked}
			transparent
			animationType="fade"
			onRequestClose={() => {}}
		>
			<View style={styles.dialog}>
				<View style={styles.dialogPanel}>
					<Text style={[styles.h2, styles.dialogTitle]}>{t("lock.title")}</Text>
					<Text style={[styles.text, styles.muted]}>{t("lock.subtitle")}</Text>

					<View style={[styles.field, { marginTop: 20 }]}>
						<Text style={styles.fieldLabel}>{t("lock.passwordLabel")}</Text>
						<TextInput
							style={[styles.input, focused && styles.inputFocus]}
							value={password}
							onChangeText={setPassword}
							placeholder={t("lock.passwordPlaceholder")}
							placeholderTextColor={colors.textPlaceholder}
							secureTextEntry
							autoFocus
							editable={!submitting}
							onFocus={() => setFocused(true)}
							onBlur={() => setFocused(false)}
							onSubmitEditing={handleUnlock}
						/>
						{error && (
							<Text style={[styles.text, styles.small, styles.fieldError]}>
								{error}
							</Text>
						)}
					</View>

					<View style={styles.dialogActions}>
						<Pressable
							style={({ pressed }) => [
								styles.btn,
								styles.btnPrimary,
								pressed && styles.btnPrimaryPressed,
								submitting && styles.btnDisabled,
							]}
							onPress={handleUnlock}
							accessibilityRole="button"
							disabled={submitting}
						>
							<Text style={[styles.btnText, styles.btnPrimaryText]}>
								{submitting ? t("lock.unlocking") : t("lock.unlock")}
							</Text>
						</Pressable>
					</View>
				</View>
			</View>
		</Modal>
	);
}
