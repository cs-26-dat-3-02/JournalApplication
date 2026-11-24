// Locked-mode consent screen handed to the patient on a tablet before their
// first treatment. The screen walks through a small 3-step state machine:
//
//   "sign" ──(accept + upload signature)──▶ "accepted" ──(practitioner unlocks)──▶ onComplete("accepted")
//          └──(decline / "Nej tak")───────▶ "declined" ──(practitioner unlocks)──▶ onComplete("declined")
//
// Matches `frontend_demo/samtykke.html`, `samtykke-retur.html` and `samtykke-afvist.html`.
import { useState } from "react";
import {
	Pressable,
	ScrollView,
	StyleSheet,
	Text,
	TextInput,
	useWindowDimensions,
	View,
} from "react-native";
import Svg, { Circle, Rect } from "react-native-svg";
import { colors, radius, styles } from "../../../styles";
import { registerConsent } from "../../api/patientAdministration";
import Icon from "../../components/Icon";
import type { Id, ImageFile, Language } from "../../types/common";
import type { PatientData, RetentionPeriod } from "../../types/organisation";
import { formatDate } from "../../utils/format";
import { consentLanguages, consentTexts } from "./consentTexts";
import SignaturePad, {
	exportSignatureImage,
	type PadSize,
	type Stroke,
} from "./SignaturePad";

export type ConsentOutcome = "accepted" | "declined";
type ScreenStep = "sign" | "accepted" | "declined";

export interface ConsentScreenProps {
	/** Database id of the pending patient giving consent. */
	patientId: Id;
	/** Patient's first name, shown in the greeting ("Hej {firstName}"). */
	patientFirstName: string;
	/** Patient's full name, shown under the signature line. */
	patientFullName: string;
	/** Clinic name shown in the top bar and consent text. */
	clinicName?: string;
	/** Retention period in years shown in bullet 3 (5, 7, or 10). */
	retentionYears?: RetentionPeriod;
	/** Initial language chosen before handing the tablet to the patient. */
	initialLanguage?: Language;
	/** Optional master data saved together with the consent registration. */
	patientData?: PatientData;
	/**
	 * Overrides the default `registerConsent` API call when the patient signs
	 * and confirms consent (e.g. for tests or local preview mode).
	 */
	onSubmitConsent?: (signature: ImageFile, language: Language) => Promise<void>;
	/** Optional callback invoked when the patient taps "Nej tak". */
	onDeclineConsent?: () => Promise<void> | void;
	/**
	 * Verifies the practitioner's password on the handback screen. Return `true`
	 * to unlock, or `false` to show an invalid-password error.
	 *
	 * TODO (#21 accesscontrol): default to `unlock(password)` once login/unlock is implemented.
	 */
	onUnlock?: (
		password: string,
		outcome: ConsentOutcome,
	) => Promise<boolean> | boolean;
	/** Called after unlocking succeeds so the caller can close the consent screen. */
	onComplete?: (outcome: ConsentOutcome) => void;
}

/** Local calendar date as `YYYY-MM-DD` so `formatDate` is unaffected by UTC offsets. */
function todayIso(): string {
	const now = new Date();
	const y = now.getFullYear();
	const m = String(now.getMonth() + 1).padStart(2, "0");
	const d = String(now.getDate()).padStart(2, "0");
	return `${y}-${m}-${d}`;
}

/** Clinic logo mark matching `frontend_demo/samtykke.html`. */
function ClinicMark() {
	return (
		<Svg width={32} height={32} viewBox="0 0 100 100">
			<Circle cx={50} cy={50} r={50} fill={colors.accent} />
			<Circle cx={73} cy={37} r={8.5} fill={colors.surface} />
			<Rect x={65} y={51} width={16} height={50} rx={8} fill={colors.surface} />
		</Svg>
	);
}

/**
 * Locked-mode patient consent and signature screen.
 * Matches `frontend_demo/samtykke.html`, `samtykke-retur.html` and `samtykke-afvist.html`.
 */
export default function ConsentScreen({
	patientId,
	patientFirstName,
	patientFullName,
	clinicName = "Kliniknavn",
	retentionYears = 5,
	initialLanguage = "da",
	patientData,
	onSubmitConsent,
	onDeclineConsent,
	onUnlock,
	onComplete,
}: ConsentScreenProps) {
	const { width } = useWindowDimensions();
	// Switch to stacked buttons and tighter padding on narrow screens (phones/split view).
	const compact = width < 720;

	// --- Screen & accessibility state ---
	const [language, setLanguage] = useState<Language>(initialLanguage);
	const [largeText, setLargeText] = useState(false);
	const [step, setStep] = useState<ScreenStep>("sign");
	const [detailsOpen, setDetailsOpen] = useState(false);

	// --- Signature pad state (owned here so "Skriv igen" and submit share the same strokes) ---
	const [strokes, setStrokes] = useState<Stroke[]>([]);
	const [padSize, setPadSize] = useState<PadSize>({ width: 640, height: 220 });
	// Pauses the parent ScrollView while the patient's finger is down on the pad.
	const [isDrawing, setIsDrawing] = useState(false);

	// --- Submission state ---
	const [submitting, setSubmitting] = useState(false);
	const [signError, setSignError] = useState<string | null>(null);
	const [signedDate, setSignedDate] = useState<string>(() =>
		formatDate(todayIso()),
	);

	// --- Practitioner handback unlock state ---
	const [password, setPassword] = useState("");
	const [passwordFocused, setPasswordFocused] = useState(false);
	const [unlocking, setUnlocking] = useState(false);
	const [unlockError, setUnlockError] = useState<string | null>(null);

	const copy = consentTexts[language];
	// Scales all patient-facing typography up by 18% when "Aa Større tekst" is active.
	const scale = largeText ? 1.18 : 1;
	const sz = (base: number) => Math.round(base * scale);

	const hasSignature = strokes.length > 0;
	const points = copy.points(clinicName, retentionYears);

	const handleClear = () => {
		setStrokes([]);
		setSignError(null);
	};

	/** Exports the drawn strokes to an image file, sends consent, then switches to the handback card. */
	const handleAccept = async () => {
		if (!hasSignature) {
			setSignError(copy.signatureRequired);
			return;
		}
		if (submitting) return;

		setSubmitting(true);
		setSignError(null);
		try {
			const signature = exportSignatureImage(
				strokes,
				padSize,
				`consent-${patientId}`,
			);
			if (onSubmitConsent) {
				await onSubmitConsent(signature, language);
			} else {
				await registerConsent(patientId, signature, language, patientData);
			}
			setSignedDate(formatDate(todayIso()));
			setStep("accepted");
		} catch {
			setSignError(copy.saveError);
		} finally {
			setSubmitting(false);
		}
	};

	/** Records a refusal (if caller handles it) and locks the screen on the declined handback card. */
	const handleDecline = async () => {
		if (submitting) return;
		setSubmitting(true);
		setSignError(null);
		try {
			await onDeclineConsent?.();
			setStep("declined");
		} catch {
			setSignError(copy.saveError);
		} finally {
			setSubmitting(false);
		}
	};

	/** Verifies the practitioner's password before calling `onComplete` to leave locked mode. */
	const handleUnlock = async () => {
		if (unlocking || step === "sign") return;
		if (password.trim().length === 0) {
			setUnlockError(copy.unlockEmptyError);
			return;
		}
		setUnlocking(true);
		setUnlockError(null);
		try {
			// Without an onUnlock callback, accept any non-empty password until #21 (accesscontrol) exists.
			const ok = onUnlock ? await onUnlock(password, step) : true;
			if (!ok) {
				setUnlockError(copy.unlockError);
				return;
			}
			setPassword("");
			onComplete?.(step);
		} catch {
			setUnlockError(copy.unlockError);
		} finally {
			setUnlocking(false);
		}
	};

	return (
		<View style={local.locked}>
			{/* Locked top bar */}
			<View style={[local.lockedBar, compact && local.lockedBarCompact]}>
				<View style={local.lockPill}>
					<Icon name="lock" size={18} color={colors.textInverse} />
					<Text style={local.lockPillText}>{copy.lockedMode}</Text>
				</View>

				<View style={styles.brand}>
					<ClinicMark />
					<Text style={styles.brandTitle}>{clinicName}</Text>
				</View>

				<View style={styles.row}>
					<Pressable
						accessibilityRole="button"
						accessibilityState={{ selected: largeText }}
						onPress={() => setLargeText((prev) => !prev)}
						style={({ pressed }) => [
							styles.btn,
							styles.btnSecondary,
							styles.btnSm,
							largeText && local.textToggleOn,
							pressed && styles.btnSecondaryPressed,
						]}
					>
						<Text
							style={[
								styles.btnText,
								styles.btnSecondaryText,
								styles.btnSmText,
							]}
						>
							{largeText ? copy.normalText : copy.largerText}
						</Text>
					</Pressable>

					<View style={styles.lang} accessibilityRole="tablist">
						{consentLanguages.map((item) => {
							const active = item.code === language;
							return (
								<Pressable
									key={item.code}
									accessibilityRole="tab"
									accessibilityState={{ selected: active }}
									onPress={() => setLanguage(item.code)}
									style={[styles.langItem, active && styles.langItemOn]}
								>
									<Text style={[styles.langText, active && styles.langTextOn]}>
										{item.label}
									</Text>
								</Pressable>
							);
						})}
					</View>
				</View>
			</View>

			{/* Main content */}
			<ScrollView
				scrollEnabled={!isDrawing}
				contentContainerStyle={[
					local.lockedMain,
					step !== "sign" && local.lockedMainCentered,
					compact && local.lockedMainCompact,
				]}
				keyboardShouldPersistTaps="handled"
			>
				{step === "sign" ? (
					<View
						style={[
							styles.card,
							local.consentCard,
							compact && local.consentCardCompact,
						]}
					>
						<Text style={[styles.label, local.consentLabel]}>{copy.label}</Text>
						<Text
							accessibilityRole="header"
							style={[
								styles.h1,
								local.consentHeading,
								{
									fontSize: sz(compact ? 30 : 40),
									lineHeight: sz(compact ? 36 : 48),
								},
							]}
						>
							{copy.title}
						</Text>
						<Text
							style={[
								local.consentLead,
								{ fontSize: sz(22), lineHeight: sz(34) },
							]}
						>
							{copy.lead(patientFirstName)}
						</Text>

						<View style={local.bulletList}>
							{points.map((point, index) => (
								<View key={point} style={local.bulletItem}>
									<View style={local.bulletNumber}>
										<Text style={local.bulletNumberText}>{index + 1}</Text>
									</View>
									<Text
										style={[
											local.bulletText,
											{ fontSize: sz(20), lineHeight: sz(30) },
										]}
									>
										{point}
									</Text>
								</View>
							))}
						</View>

						{/* Collapsible full legal consent text */}
						<View style={local.detailsBox}>
							<Pressable
								accessibilityRole="button"
								accessibilityState={{ expanded: detailsOpen }}
								onPress={() => setDetailsOpen((prev) => !prev)}
								style={({ pressed }) => [
									local.detailsSummary,
									pressed && local.detailsSummaryPressed,
								]}
							>
								<Text
									style={[
										local.detailsSummaryText,
										{ fontSize: sz(17), lineHeight: sz(24) },
									]}
								>
									{detailsOpen ? copy.readFullOpen : copy.readFullClosed}
								</Text>
								<View
									style={[
										local.detailsChevron,
										detailsOpen && local.detailsChevronOpen,
									]}
								>
									<Icon name="chev" size={20} color={colors.textMuted} />
								</View>
							</Pressable>
							{detailsOpen && (
								<View style={local.detailsBody}>
									<Text
										style={[
											styles.text,
											{ fontSize: sz(17), lineHeight: sz(27) },
										]}
									>
										{copy.fullText(clinicName)}
									</Text>
								</View>
							)}
						</View>

						{/* Signature section */}
						<View style={local.signSection}>
							<Text
								style={[styles.h2, { fontSize: sz(22), lineHeight: sz(28) }]}
							>
								{copy.signatureHeading}
							</Text>

							<SignaturePad
								strokes={strokes}
								onChangeStrokes={(updater) => {
									setSignError(null);
									setStrokes(updater);
								}}
								onSizeChange={setPadSize}
								onDrawingChange={setIsDrawing}
								hint={copy.signatureHint}
								accessibilityLabel={copy.signaturePadLabel}
								hintFontSize={sz(17)}
								disabled={submitting}
							/>

							<View style={[styles.row, local.signMetaRow]}>
								<Text style={[styles.muted, { fontSize: sz(17) }]}>
									{patientFullName} · {signedDate}
								</Text>
								<Pressable
									accessibilityRole="button"
									disabled={!hasSignature || submitting}
									onPress={handleClear}
									style={({ pressed }) => [
										local.clearButton,
										(!hasSignature || submitting) && styles.btnDisabled,
										pressed && local.clearButtonPressed,
									]}
								>
									<Text style={[styles.linkBtn, { fontSize: sz(17) }]}>
										{copy.clearSignature}
									</Text>
								</Pressable>
							</View>

							{signError && (
								<View
									style={[styles.notice, styles.noticeWarn, local.errorNotice]}
								>
									<Icon name="alert" size={20} color={colors.textWarning} />
									<Text
										style={[
											styles.noticeText,
											{ fontSize: sz(15), lineHeight: sz(22) },
										]}
									>
										{signError}
									</Text>
								</View>
							)}

							<View
								style={[
									local.consentActions,
									compact && local.consentActionsCompact,
								]}
							>
								<Pressable
									accessibilityRole="button"
									disabled={submitting}
									onPress={handleDecline}
									style={({ pressed }) => [
										styles.btn,
										styles.btnSecondary,
										styles.btnXl,
										!compact && local.declineButton,
										submitting && styles.btnDisabled,
										pressed && styles.btnSecondaryPressed,
									]}
								>
									<Text
										style={[
											styles.btnText,
											styles.btnSecondaryText,
											styles.btnXlText,
											{ fontSize: sz(21) },
										]}
									>
										{copy.decline}
									</Text>
								</Pressable>

								<Pressable
									accessibilityRole="button"
									disabled={submitting || !hasSignature}
									onPress={handleAccept}
									style={({ pressed }) => [
										styles.btn,
										styles.btnPrimary,
										styles.btnXl,
										!compact && local.acceptButton,
										(submitting || !hasSignature) && styles.btnDisabled,
										pressed && styles.btnPrimaryPressed,
									]}
								>
									<Icon name="check" size={22} color={colors.textInverse} />
									<Text
										style={[
											styles.btnText,
											styles.btnPrimaryText,
											styles.btnXlText,
											{ fontSize: sz(21) },
										]}
									>
										{submitting ? copy.saving : copy.accept}
									</Text>
								</Pressable>
							</View>
						</View>
					</View>
				) : (
					<View
						style={[
							styles.card,
							local.handbackCard,
							compact && local.handbackCompact,
						]}
					>
						<View style={[styles.iconHero, local.handbackIcon]}>
							<Icon
								name={step === "accepted" ? "check" : "x"}
								size={step === "accepted" ? 44 : 40}
								color={colors.textAccent}
							/>
						</View>

						<Text
							accessibilityRole="header"
							style={[
								styles.h1,
								local.handbackHeading,
								{ fontSize: sz(34), lineHeight: sz(42) },
							]}
						>
							{step === "accepted"
								? copy.acceptedTitle(patientFirstName)
								: copy.declinedTitle}
						</Text>

						<Text
							style={[
								local.handbackPrimary,
								{ fontSize: sz(21), lineHeight: sz(30) },
							]}
						>
							{step === "accepted"
								? copy.acceptedDate(signedDate)
								: copy.declinedBody}
						</Text>

						<Text
							style={[
								styles.muted,
								local.handbackMuted,
								{ fontSize: sz(21), lineHeight: sz(30) },
							]}
						>
							{copy.handbackPrompt}
						</Text>

						<View style={[styles.divider, local.handbackDivider]} />

						<View style={[styles.stack, local.unlockForm]}>
							<View style={styles.field}>
								<Text style={[styles.fieldLabel, { fontSize: sz(14) }]}>
									{copy.unlockLabel}
								</Text>
								<TextInput
									value={password}
									onChangeText={(text) => {
										setPassword(text);
										setUnlockError(null);
									}}
									onFocus={() => setPasswordFocused(true)}
									onBlur={() => setPasswordFocused(false)}
									onSubmitEditing={handleUnlock}
									placeholder={copy.unlockPlaceholder}
									placeholderTextColor={colors.textPlaceholder}
									secureTextEntry
									autoCapitalize="none"
									autoCorrect={false}
									editable={!unlocking}
									style={[styles.input, passwordFocused && styles.inputFocus]}
								/>
								{unlockError && (
									<Text style={styles.fieldError}>{unlockError}</Text>
								)}
							</View>

							<Pressable
								accessibilityRole="button"
								disabled={unlocking}
								onPress={handleUnlock}
								style={({ pressed }) => [
									styles.btn,
									styles.btnDark,
									styles.btnLg,
									styles.btnBlock,
									unlocking && styles.btnDisabled,
									pressed && styles.btnDarkPressed,
								]}
							>
								<Icon name="unlock" size={20} color={colors.textInverse} />
								<Text
									style={[styles.btnText, styles.btnDarkText, styles.btnLgText]}
								>
									{unlocking ? copy.unlocking : copy.unlockButton}
								</Text>
							</Pressable>
						</View>
					</View>
				)}
			</ScrollView>
		</View>
	);
}

// Consent-screen-only layout and overrides; shared controls, typography, cards
// and language tabs come from `styles` in `frontend/styles.ts`.
const local = StyleSheet.create({
	locked: {
		flex: 1,
		backgroundColor: colors.surfaceSoft,
	},
	lockedBar: {
		flexDirection: "row",
		flexWrap: "wrap",
		alignItems: "center",
		justifyContent: "space-between",
		gap: 16,
		paddingVertical: 16,
		paddingHorizontal: 32,
		backgroundColor: colors.surface,
		borderBottomWidth: 1,
		borderBottomColor: colors.border,
	},
	lockedBarCompact: {
		paddingHorizontal: 16,
		paddingVertical: 12,
	},
	lockPill: {
		flexDirection: "row",
		alignItems: "center",
		gap: 10,
		height: 40,
		paddingHorizontal: 16,
		borderRadius: radius.pill,
		backgroundColor: colors.surfaceDark,
	},
	lockPillText: {
		fontSize: 14,
		fontWeight: "700",
		color: colors.textInverse,
	},
	textToggleOn: {
		borderColor: colors.accent,
		backgroundColor: colors.accentSoft,
	},
	lockedMain: {
		flexGrow: 1,
		alignItems: "center",
		paddingTop: 40,
		paddingHorizontal: 32,
		paddingBottom: 56,
	},
	lockedMainCentered: {
		justifyContent: "center",
	},
	lockedMainCompact: {
		paddingTop: 20,
		paddingHorizontal: 16,
		paddingBottom: 32,
	},
	consentCard: {
		width: "100%",
		maxWidth: 900,
		paddingVertical: 48,
		paddingHorizontal: 56,
		borderWidth: 0,
		borderRadius: 28,
	},
	consentCardCompact: {
		paddingVertical: 28,
		paddingHorizontal: 20,
		borderRadius: radius.lg,
	},
	consentLabel: {
		marginBottom: 10,
	},
	consentHeading: {
		letterSpacing: -0.4,
		marginBottom: 18,
	},
	consentLead: {
		color: colors.textStrong,
	},
	bulletList: {
		marginTop: 24,
		marginBottom: 8,
		gap: 14,
	},
	bulletItem: {
		flexDirection: "row",
		alignItems: "flex-start",
		gap: 16,
	},
	bulletNumber: {
		alignItems: "center",
		justifyContent: "center",
		width: 36,
		height: 36,
		borderRadius: radius.pill,
		backgroundColor: colors.accentSoft,
	},
	bulletNumberText: {
		fontSize: 16,
		fontWeight: "700",
		color: colors.textAccent,
	},
	bulletText: {
		flex: 1,
		color: colors.textStrong,
	},
	detailsBox: {
		marginTop: 20,
		borderWidth: 1,
		borderColor: colors.border,
		borderRadius: radius.md,
		backgroundColor: colors.background,
		overflow: "hidden",
	},
	detailsSummary: {
		flexDirection: "row",
		alignItems: "center",
		justifyContent: "space-between",
		gap: 12,
		paddingVertical: 14,
		paddingHorizontal: 18,
	},
	detailsSummaryPressed: {
		backgroundColor: colors.surfaceSoft,
	},
	detailsSummaryText: {
		flex: 1,
		fontWeight: "700",
		color: colors.textStrong,
	},
	detailsChevron: {
		transform: [{ rotate: "0deg" }],
	},
	detailsChevronOpen: {
		transform: [{ rotate: "90deg" }],
	},
	detailsBody: {
		paddingHorizontal: 18,
		paddingBottom: 18,
		paddingTop: 4,
	},
	signSection: {
		marginTop: 32,
	},
	signMetaRow: {
		justifyContent: "space-between",
		marginTop: 10,
	},
	clearButton: {
		padding: 4,
		borderRadius: radius.sm,
	},
	clearButtonPressed: {
		opacity: 0.7,
	},
	errorNotice: {
		marginTop: 16,
	},
	consentActions: {
		flexDirection: "row",
		gap: 16,
		marginTop: 32,
	},
	consentActionsCompact: {
		flexDirection: "column-reverse",
	},
	declineButton: {
		flex: 1,
	},
	acceptButton: {
		flex: 1.4,
	},
	handbackCard: {
		width: "100%",
		maxWidth: 560,
		alignItems: "center",
		padding: 48,
		borderWidth: 0,
		borderRadius: 28,
	},
	handbackCompact: {
		padding: 28,
		borderRadius: radius.lg,
	},
	handbackIcon: {
		width: 96,
		height: 96,
		marginBottom: 24,
		backgroundColor: colors.accentSoft,
	},
	handbackHeading: {
		textAlign: "center",
	},
	handbackPrimary: {
		marginTop: 12,
		textAlign: "center",
		color: colors.textStrong,
	},
	handbackMuted: {
		marginTop: 6,
		textAlign: "center",
	},
	handbackDivider: {
		alignSelf: "stretch",
		marginHorizontal: 0,
		marginTop: 36,
		marginBottom: 24,
	},
	unlockForm: {
		alignSelf: "stretch",
	},
});
