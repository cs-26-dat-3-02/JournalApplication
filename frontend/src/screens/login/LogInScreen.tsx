import React, { useEffect, useState } from "react";
import { StyleSheet, Text, View, TextInput, TouchableOpacity, Alert, ScrollView } from "react-native";
import { styles, colors } from "../../../styles";
import { logIn } from "../../api/accessControl";
import { getLanguage, setLanguage, subscribeLanguage, t, type Language } from "../../i18n";
import StatusMessage from "../../components/StatusMessage";
import type { UserData } from "../../types/organisation";

type LogInScreenProps = {
	onLoginSuccess?: (user: UserData) => void;
};

export default function LogInScreen({ onLoginSuccess }: LogInScreenProps) {
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [loading, setLoading] = useState(false);
	const [emailError, setEmailError] = useState<string | null>(null);
	const [passwordError, setPasswordError] = useState<string | null>(null);
	const emailRegex = /^(?!.*\.\.)(?!\.)([A-Za-z0-9_+%-]+(?:\.[A-Za-z0-9_+%-]+)*)@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+$/;
	const passwordRegex = /^(?=.*[0-9])(?=.*[A-ZÆØÅ])(?=.*[^a-zA-Z0-9æøåÆØÅ]).{8,}$/;
	const [statusMessage, setStatusMessage] = useState<{
		title: string;
		text: string;
	} | null>(null);

	const [, setLanguageTick] = useState(0);
	const currentLang = getLanguage();

	useEffect(() => {
		return subscribeLanguage(() => {
			setLanguageTick((tick) => tick + 1);
		});
	}, []);

	const handleLogin = async () => {
		setEmailError(null);
		setPasswordError(null);

		const trimmedEmail = email.trim();

		if (!trimmedEmail || !emailRegex.test(trimmedEmail)) {
			setEmailError(t("login.emailInvalid"));
			return;
		}

		if (!password || !passwordRegex.test(password)) {
			setPasswordError(t("login.passwordInvalid"));
			return;
		}

		try {
			setLoading(true);
			const user = await logIn(trimmedEmail, password);
			onLoginSuccess?.(user);
			console.log("Logget ind med rolle:", user.role);
			setStatusMessage({
				title: t("login.successTitle"),
				text: t("login.successMessage", { email: user.email }),
			});
			onLoginSuccess?.(user);
		} catch (error: unknown) {
			const message = error instanceof Error ? error.message : String(error ?? "");
			Alert.alert(t("login.failed"), message);
		} finally {
			setLoading(false);
		}
	};

	return (
		<View style={[styles.screen, localStyles.container]}>
			{statusMessage ? (
				<StatusMessage
					title={statusMessage.title}
					text={statusMessage.text}
					onHide={() => setStatusMessage(null)}
				/>
			) : null}
			{/* VENSTRE SIDE: Branding / Info */}
			<View style={localStyles.leftContainer}>
				<View>
					<View style={[styles.brand, { marginBottom: 24 }]}>
						<View style={localStyles.infoIcon}>
							<Text style={localStyles.infoIconText}>i</Text>
						</View>
						<View>
							<Text style={localStyles.brandTitle}>Fodpleje Journal</Text>
							<Text style={localStyles.brandSub}>By innowell · online education</Text>
						</View>
					</View>

					<Text style={localStyles.heroText}>{t("login.heroTitle")}</Text>
					<Text style={[styles.text, localStyles.heroSubText]}>
						{t("login.heroSub")}
					</Text>
				</View>

				{/* Bund på venstre side: GDPR og Sprog */}
				<View style={[styles.actionbarInner, { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 10 }]}>
					<Text style={localStyles.gdprText}>{t("login.gdpr")}</Text>
					<View style={styles.row}>
						{(
							[
								{ label: "DA", code: "da" },
								{ label: "EN", code: "en" },
								{ label: "DE", code: "de" },
							] as const satisfies ReadonlyArray<{ label: string; code: Language }>
						).map(({ label, code }) => {
							const isActive = currentLang === code;
							return (
								<TouchableOpacity
									key={code}
									style={[localStyles.langBtn, isActive && localStyles.langBtnActive]}
									onPress={() => setLanguage(code)}
								>
									<Text style={[localStyles.langText, isActive && localStyles.langTextActive]}>
										{label}
									</Text>
								</TouchableOpacity>
							);
						})}
					</View>
				</View>
			</View>

			{/* HØJRE SIDE: Login Formular */}
			<View style={localStyles.rightContainer}>
				<ScrollView
					contentContainerStyle={localStyles.scrollContent}
					showsVerticalScrollIndicator={false}
				>
					{/* Klinik-kort */}
					<View style={[styles.card, styles.cardPad, localStyles.clinicCard]}>
						<View style={localStyles.clinicIconBox}>
							<Text style={localStyles.clinicIconText}>🏥</Text>
						</View>
						<View>
							<Text style={styles.label}>KLINIK</Text>
							<Text style={styles.h3}>Kliniknavn</Text>
						</View>
					</View>

					<View style={localStyles.formContainer}>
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
							/>
							{emailError ? (
								<Text style={{ color: "#ff6b6b", fontSize: 12, marginTop: 6 }}>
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
							/>
							{passwordError ? (
								<Text style={{ color: "#ff6b6b", fontSize: 12, marginTop: 6 }}>
									{passwordError}
								</Text>
							) : null}
						</View>

						{/* Glemt adgangskode */}
						<View style={[styles.row, { justifyContent: "flex-end", marginVertical: 16, width: "100%" }]}>
							<TouchableOpacity>
								<Text style={styles.linkBtn}>{t("login.forgotPassword")}</Text>
							</TouchableOpacity>
						</View>

						{/* Log ind Knap */}
						<TouchableOpacity
							style={[styles.btn, styles.btnPrimary, loading && styles.btnDisabled, { marginTop: 24 }]}
							onPress={handleLogin}
							disabled={loading}
						>
							<Text style={[styles.btnText, styles.btnPrimaryText]}>{t("login.submit")}</Text>
						</TouchableOpacity>

						<Text style={[styles.text, styles.muted, localStyles.registerSubText]}>
							{t("login.newUser")} <Text style={styles.linkBtn}>{t("login.introVideo")}</Text>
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
		backgroundColor: colors.surfaceDark,
	},
	leftContainer: {
		flex: 1,
		backgroundColor: colors.surfaceDarkPressed,
		padding: 32,
		justifyContent: "space-between",
		borderRightWidth: 1,
		borderRightColor: colors.borderStrong,
	},
	rightContainer: {
		flex: 1.3,
		backgroundColor: colors.surfaceDark,
	},
	scrollContent: {
		padding: 40,
		justifyContent: "center",
		alignItems: "center",
		flexGrow: 1,
	},
	formContainer: {
		width: "100%",
		maxWidth: 380,
	},
	infoIcon: {
		width: 36,
		height: 36,
		borderRadius: 18,
		backgroundColor: colors.surfaceDark,
		justifyContent: "center",
		alignItems: "center",
	},
	infoIconText: {
		color: colors.textInverse,
		fontStyle: "italic",
		fontWeight: "bold",
	},
	brandTitle: {
		fontSize: 16,
		fontWeight: "700",
		color: colors.textInverse,
	},
	brandSub: {
		fontSize: 12,
		color: colors.textMuted,
	},
	heroText: {
		fontSize: 28,
		fontWeight: "700",
		color: colors.textInverse,
		marginBottom: 16,
		lineHeight: 36,
	},
	heroSubText: {
		color: colors.textMuted,
	},
	gdprText: {
		color: colors.textMuted,
		fontSize: 12,
	},
	langBtn: {
		paddingVertical: 6,
		paddingHorizontal: 12,
		borderRadius: 6,
		backgroundColor: colors.surfaceDark,
		borderWidth: 1,
		borderColor: colors.borderStrong,
		marginLeft: 6,
	},
	langBtnActive: {
		backgroundColor: colors.surface,
		borderColor: colors.borderPressed,
	},
	langText: {
		color: colors.textMuted,
		fontSize: 12,
		fontWeight: "bold",
	},
	langTextActive: {
		color: colors.textStrong,
	},
	clinicCard: {
		flexDirection: "row",
		alignItems: "center",
		width: "100%",
		maxWidth: 380,
		marginBottom: 30,
		backgroundColor: colors.surfaceDarkPressed,
		borderColor: colors.borderStrong,
	},
	clinicIconBox: {
		width: 40,
		height: 40,
		backgroundColor: colors.surfaceDark,
		borderRadius: 6,
		justifyContent: "center",
		alignItems: "center",
		marginRight: 14,
	},
	clinicIconText: {
		fontSize: 20,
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