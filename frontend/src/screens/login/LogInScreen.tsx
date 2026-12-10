import { useState } from "react";
import {
	ScrollView,
	StyleSheet,
	Text,
	TextInput,
	TouchableOpacity,
	View,
} from "react-native";
import { colors, styles } from "../../../styles";
import { logIn } from "../../api/accessControl";
import StatusMessage from "../../components/StatusMessage";
import { type Language, setLanguage, t, useLanguage } from "../../i18n";
import type { UserData } from "../../types/organisation";

type LogInScreenProps = {
	onLoginSuccess?: (user: UserData) => void;
};

/** The login screen. */
export default function LogInScreen({ onLoginSuccess }: LogInScreenProps) {
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [loading, setLoading] = useState(false);
	const [emailError, setEmailError] = useState<string | null>(null);
	const [passwordError, setPasswordError] = useState<string | null>(null);
	const emailRegex =
		/^(?!.*\.\.)(?!\.)([A-Za-z0-9_+%-]+(?:\.[A-Za-z0-9_+%-]+)*)@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+$/;
	const [statusMessage, setStatusMessage] = useState<{
		title: string;
		text: string;
		variant: "error";
	} | null>(null);
	const currentLang = useLanguage();

	/** Checks the email and password, then logs in. Shows an error if it fails. */
	const handleLogin = async () => {
		setEmailError(null);
		setPasswordError(null);
		const trimmedEmail = email.trim();
		let hasValidationError = false;

		if (!trimmedEmail || !emailRegex.test(trimmedEmail)) {
			setEmailError(t("login.emailInvalid"));
			hasValidationError = true;
		}
		if (!password) {
			setPasswordError(t("login.passwordInvalid"));
			hasValidationError = true;
		}
		if (hasValidationError) return;

		try {
			setLoading(true);
			const user = await logIn(trimmedEmail, password);
			onLoginSuccess?.(user);
		} catch {
			setStatusMessage({
				title: t("login.failed"),
				text: "",
				variant: "error",
			});
		} finally {
			setLoading(false);
		}
	};

	return (
		<View style={[styles.screen, localStyles.container]}>
			{statusMessage ? (
				<View style={styles.statusOverlay} pointerEvents="box-none">
					<StatusMessage
						title={statusMessage.title}
						text={statusMessage.text}
						variant={statusMessage.variant}
						onHide={() => setStatusMessage(null)}
					/>
				</View>
			) : null}
			{/* VENSTRE SIDE: Branding / Info */}
			<View style={styles.splitLeft}>
				<View style={[styles.brand, { marginBottom: 24 }]}>
					<View style={styles.iconCircle}>
						<Text style={styles.iconCircleText}>i</Text>
					</View>
					<View>
						<Text style={styles.brandTitle}>Fodpleje Journal</Text>
						<Text style={styles.brandSub}>By innowell · online education</Text>
					</View>
				</View>

				<View style={localStyles.heroBlock}>
					<Text style={[styles.h1, localStyles.heroText]}>
						{t("login.heroTitle")}
					</Text>
					<Text style={[styles.text, styles.muted]}>{t("login.heroSub")}</Text>
				</View>

				{/* Bund på venstre side: GDPR og Sprog */}
				<View style={[styles.row, { justifyContent: "space-between" }]}>
					<Text style={[styles.text, styles.xs, styles.muted]}>
						{t("login.gdpr")}
					</Text>
					<View style={styles.row}>
						{(
							[
								{ label: "DA", code: "da" },
								{ label: "EN", code: "en" },
								{ label: "DE", code: "de" },
							] as const satisfies ReadonlyArray<{
								label: string;
								code: Language;
							}>
						).map(({ label, code }) => {
							const isActive = currentLang === code;
							return (
								<TouchableOpacity
									key={code}
									style={[styles.langBtn, isActive && styles.langBtnActive]}
									onPress={() => setLanguage(code)}
								>
									<Text
										style={[styles.langText, isActive && styles.langTextActive]}
									>
										{label}
									</Text>
								</TouchableOpacity>
							);
						})}
					</View>
				</View>
			</View>
			{/* HØJRE SIDE: Login Formular */}
			<View style={styles.splitRight}>
				<ScrollView
					contentContainerStyle={styles.centeredFormScroll}
					showsVerticalScrollIndicator={false}
				>
					{/* Klinik-kort */}
					<View style={[styles.card, styles.cardPad, localStyles.clinicCard]}>
						<View style={styles.iconBox}>
							<Text style={styles.iconBoxEmoji}>🏥</Text>
						</View>
						<View>
							<Text style={styles.label}>{t("login.clinicLabel")}</Text>
							<Text style={styles.h3}>Kliniknavn</Text>
						</View>
					</View>
					<View style={styles.formBox}>
						<Text style={styles.h2}>{t("login.title")}</Text>
						<Text style={[styles.text, styles.muted, localStyles.loginSub]}>
							{t("login.subtitle")}
						</Text>
						{/* E-mail felt */}
						<View style={styles.field}>
							<Text style={styles.fieldLabel}>{t("login.emailLabel")}</Text>
							<TextInput
								style={styles.input}
								placeholder={t("login.emailPlaceholder")}
								placeholderTextColor={colors.textPlaceholder}
								keyboardType="email-address"
								autoCapitalize="none"
								value={email}
								onChangeText={(text) => {
									setEmail(text);
									if (emailError) setEmailError(null);
								}}
								onSubmitEditing={handleLogin}
							/>
							{emailError ? (
								<Text style={[styles.text, styles.xs, styles.fieldError]}>
									{emailError}
								</Text>
							) : null}
						</View>
						{/* Adgangskode felt */}
						<View style={[styles.field, { marginTop: 16 }]}>
							<Text style={styles.fieldLabel}>{t("login.passwordLabel")}</Text>
							<TextInput
								style={styles.input}
								placeholder={t("login.passwordPlaceholder")}
								placeholderTextColor={colors.textPlaceholder}
								secureTextEntry
								value={password}
								onChangeText={(text) => {
									setPassword(text);
									if (passwordError) setPasswordError(null);
								}}
								onSubmitEditing={handleLogin}
							/>
							{passwordError ? (
								<Text style={[styles.text, styles.xs, styles.fieldError]}>
									{passwordError}
								</Text>
							) : null}
						</View>
						{/* Log ind Knap */}
						<TouchableOpacity
							style={[
								styles.btn,
								styles.btnPrimary,
								loading && styles.btnDisabled,
								{ marginTop: 28 },
							]}
							onPress={handleLogin}
							disabled={loading}
						>
							<Text style={[styles.btnText, styles.btnPrimaryText]}>
								{t("login.submit")}
							</Text>
						</TouchableOpacity>
						<Text
							style={[styles.text, styles.muted, localStyles.registerSubText]}
						>
							{t("login.newUser")}{" "}
							<Text style={styles.linkBtn}>{t("login.introVideo")}</Text>
						</Text>
					</View>
				</ScrollView>
			</View>
		</View>
	);
}

const localStyles = StyleSheet.create({
	container: {
		flexDirection: "row",
	},
	heroText: {
		marginBottom: 16,
	},
	heroBlock: {
		justifyContent: "center",
		maxWidth: 640,
		width: "100%",
	},
	clinicCard: {
		flexDirection: "row",
		alignItems: "center",
		width: "100%",
		maxWidth: 380,
		marginBottom: 30,
	},
	loginSub: {
		marginBottom: 24,
	},
	registerSubText: {
		textAlign: "center",
		marginTop: 20,
		marginBottom: 30,
	},
});
