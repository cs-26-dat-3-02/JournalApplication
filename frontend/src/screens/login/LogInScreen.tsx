import React, { useState } from "react";
import { StyleSheet, Text, View, TextInput, TouchableOpacity, Alert, ScrollView, Platform } from "react-native";
import { styles, colors } from "../../../styles";
import { logIn } from "../../api/accessControl";

export default function LogInScreen() {
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [language, setLanguage] = useState<"DA" | "EN" | "DE">("DA");
	const [loading, setLoading] = useState(false);
	const [emailError, setEmailError] = useState<string | null>(null);
	const [passwordError, setPasswordError] = useState<string | null>(null);
	const emailRegex = /^(?!.*\.\.)(?!\.)([A-Za-z0-9_+%-]+(?:\.[A-Za-z0-9_+%-]+)*)@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+$/;
	const passwordRegex = /^(?=.*[0-9])(?=.*[A-ZÆØÅ])(?=.*[^a-zA-Z0-9æøåÆØÅ]).{8,}$/;

	const translations = {
		DA: {
			heroTitle: "Journalføring, der følger behandlingen.",
			heroSub: "Placér fund direkte på billeder af foden, følg udviklingen fra konsultation til konsultation, og hold patientdata sikkert.",
			gdpr: "Persondata behandles efter GDPR",
			loginTitle: "Log ind",
			loginSub: "Brug din arbejds-e-mail og adgangskode.",
			emailLabel: "E-mailadresse",
			passwordLabel: "Adgangskode",
			forgotPassword: "Glemt adgangskode?",
			loginBtn: "Log ind →",
			newUser: "Ny bruger?",
			introVideo: "Se introduktionsvideoen (4 min)",
			errorTitle: "Fejl",
			emailFailed: "Email opfylder ikke kravene",
			passwordFailed: "Adgangskode skal være minimum 8 karakterer og indeholde mindst 1 stort bogstav, 1 tal, og 1 special tegn",
			loginFailed: "Login fejlede. Ukorrekt email eller adgangskode.",
		},
		EN: {
			heroTitle: "Documentation that follows the treatment.",
			heroSub: "Place findings directly on foot images, track progress from consultation to consultation, and keep patient data secure.",
			gdpr: "Personal data is processed under GDPR",
			loginTitle: "Log in",
			loginSub: "Use your work email and password.",
			emailLabel: "Email address",
			passwordLabel: "Password",
			forgotPassword: "Forgot password?",
			loginBtn: "Log in →",
			newUser: "New user?",
			introVideo: "Watch the intro video (4 min)",
			errorTitle: "Error",
			emailFailed: "Email doesn't match specifications",
			passwordFailed: "Password must be at least 8 characters long and contain at least 1 uppercase letter, 1 number, and 1 special character",
			loginFailed: "Login failed. Incorrect email address or password.",
		},
		DE: {
			heroTitle: "Dokumentation, die der Behandlung folgt.",
			heroSub: "Platzieren Sie Befunde direkt auf Fußbildern, verfolgen Sie den Verlauf von Konsultation zu Konsultation und schützen Sie Patientendaten.",
			gdpr: "Personenbezogene Daten gemäß DSGVO",
			loginTitle: "Anmelden",
			loginSub: "Verwenden Sie Ihre geschäftliche E-Mail-Adresse und Ihr Passwort.",
			emailLabel: "E-Mail-Adresse",
			passwordLabel: "Passwort",
			forgotPassword: "Passwort vergessen?",
			loginBtn: "Anmelden →",
			newUser: "Neuer Benutzer?",
			introVideo: "Einführungsvideo ansehen (4 Min.)",
			errorTitle: "Fehler",
			emailFailed: "Die E-Mail-Adresse entspricht nicht den Anforderungen",
			passwordFailed: "Das Passwort muss mindestens 8 Zeichen lang sein und mindestens 1 Großbuchstaben, 1 Zahl und 1 Sonderzeichen enthalten",
			loginFailed: "Anmeldung fehlgeschlagen. Falsche E-Mail-Adresse oder Passwort.",
		},
	};

	const t = translations[language];

	const handleLogin = async () => {
		setEmailError(null);
		setPasswordError(null);

		const trimmedEmail = email.trim();

		if (!trimmedEmail || !emailRegex.test(trimmedEmail)) {
			setEmailError(t.emailFailed);
			return;
		}

		if (!password || !passwordRegex.test(password)) {
			setPasswordError(t.passwordFailed);
			return;
		}

		try {
			setLoading(true);
			const user = await logIn(trimmedEmail, password);
			console.log("Logget ind med rolle:", user.role);
			Alert.alert("Succes", `Velkommen ${user.email}!`);
		} catch (error: any) {
			Alert.alert(t.loginFailed, error.message);
		} finally {
			setLoading(false);
		}
	};

	return (
		<View style={[styles.screen, localStyles.container]}>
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

					<Text style={localStyles.heroText}>{t.heroTitle}</Text>
					<Text style={[styles.text, localStyles.heroSubText]}>
						{t.heroSub}
					</Text>
				</View>

				{/* Bund på venstre side: GDPR og Sprog */}
				<View style={[styles.actionbarInner, { flexDirection: "row", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 10 }]}>
					<Text style={localStyles.gdprText}>{t.gdpr}</Text>
					<View style={styles.row}>
						{(["DA", "EN", "DE"] as const).map((lang) => {
							const isActive = language === lang;
							return (
								<TouchableOpacity
									key={lang}
									style={[localStyles.langBtn, isActive && localStyles.langBtnActive]}
									onPress={() => setLanguage(lang)}
								>
									<Text style={[localStyles.langText, isActive && localStyles.langTextActive]}>
										{lang}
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
						<Text style={styles.h2}>{t.loginTitle}</Text>
						<Text style={[styles.text, styles.muted, localStyles.loginSub]}>
							{t.loginSub}
						</Text>

						{/* E-mail felt */}
						<View style={styles.field}>
							<Text style={styles.fieldLabel}>{t.emailLabel}</Text>
							<TextInput
								style={styles.input}
								placeholder="[e-mail]"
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
							<Text style={styles.fieldLabel}>{t.passwordLabel}</Text>
							<TextInput
								style={styles.input}
								placeholder="••••••••••••"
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
								<Text style={styles.linkBtn}>{t.forgotPassword}</Text>
							</TouchableOpacity>
						</View>

						{/* Log ind Knap */}
						<TouchableOpacity
							style={[styles.btn, styles.btnPrimary, loading && styles.btnDisabled, { marginTop: 24 }]}
							onPress={handleLogin}
							disabled={loading}
						>
							<Text style={[styles.btnText, styles.btnPrimaryText]}>{t.loginBtn}</Text>
						</TouchableOpacity>

						<Text style={[styles.text, styles.muted, localStyles.registerSubText]}>
							{t.newUser} <Text style={styles.linkBtn}>{t.introVideo}</Text>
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