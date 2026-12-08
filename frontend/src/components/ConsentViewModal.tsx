import { useEffect, useState } from "react";
import {
	Image,
	Modal,
	Pressable,
	ScrollView,
	StyleSheet,
	Text,
	View,
} from "react-native";
import { colors, radius, styles } from "../../styles";
import { fileUrl } from "../api/http";
import { type Language, t } from "../i18n";
import type { Patient } from "../types/organisation";
import { formatDate, fullName } from "../utils/format";
import Icon from "./Icon";

const LANGUAGE_LABELS: Record<Language, string> = {
	da: "Dansk",
	en: "English",
	de: "Deutsch",
};

interface ConsentViewModalProps {
	visible: boolean;
	patient: Patient;
	clinicName: string;
	retentionYears: number;
	onClose: () => void;
}

/** Modal showing a patient's recorded consent, wording, and saved signature image. */
export default function ConsentViewModal({
	visible,
	patient,
	clinicName,
	retentionYears,
	onClose,
}: ConsentViewModalProps) {
	const [imageError, setImageError] = useState(false);

	useEffect(() => {
		if (visible) setImageError(false);
	}, [visible, patient.consentSignature]);

	const signedAt = patient.consentDate ? formatDate(patient.consentDate) : "";
	const langLabel = patient.consentLanguage
		? (LANGUAGE_LABELS[patient.consentLanguage] ?? patient.consentLanguage.toUpperCase())
		: null;
	const signatureUri = patient.consentSignature
		? fileUrl(patient.consentSignature)
		: null;

	const params = { clinicName, retentionYears };

	return (
		<Modal
			transparent
			animationType="fade"
			visible={visible}
			onRequestClose={onClose}
		>
			<Pressable style={styles.dialog} onPress={onClose}>
				<Pressable
					style={[styles.dialogPanel, css.panel]}
					onPress={(e) => e.stopPropagation()}
				>
					<Pressable
						accessibilityRole="button"
						accessibilityLabel={t("consentView.close")}
						onPress={onClose}
						style={({ pressed }) => [
							styles.iconBtn,
							styles.dialogClose,
							pressed && styles.iconBtnPressed,
						]}
					>
						<Icon name="x" color={colors.textStrong} size={24} />
					</Pressable>

					<View style={css.headerRow}>
						<View style={css.badge}>
							<Icon name="shield" color={colors.accent} size={24} />
						</View>
						<View style={css.headerText}>
							<Text style={styles.h2}>{t("consentCard.title")}</Text>
							<Text style={[styles.text, styles.small, styles.muted]}>
								{fullName(patient)}
								{signedAt ? ` · ${t("consentCard.signed", { date: signedAt })}` : ""}
								{langLabel ? ` · ${t("consentView.language")}: ${langLabel}` : ""}
							</Text>
						</View>
					</View>

					<ScrollView style={css.scroll} contentContainerStyle={css.body}>
						<View style={css.points}>
							<Text style={[styles.text, styles.small]}>• {t("consent.point1", params)}</Text>
							<Text style={[styles.text, styles.small]}>• {t("consent.point2", params)}</Text>
							<Text style={[styles.text, styles.small]}>• {t("consent.point3", params)}</Text>
							<Text style={[styles.text, styles.small]}>• {t("consent.point4", params)}</Text>
						</View>

						<Text style={[styles.text, styles.small, styles.muted]}>
							{t("consent.fullText", params)}
						</Text>

						<View style={css.signatureSection}>
							<Text style={styles.fieldLabel}>{t("consentView.signature")}</Text>
							<View style={css.signatureBox}>
								{signatureUri && !imageError ? (
									<Image
										source={{ uri: signatureUri }}
										resizeMode="contain"
										onError={() => setImageError(true)}
										style={css.signatureImage}
									/>
								) : (
									<Text style={[styles.text, styles.small, styles.muted]}>
										{t("consentView.signatureMissing")}
									</Text>
								)}
							</View>
						</View>
					</ScrollView>

					<View style={styles.dialogActions}>
						<Pressable
							accessibilityRole="button"
							onPress={onClose}
							style={({ pressed }) => [
								styles.btn,
								styles.btnPrimary,
								pressed && styles.btnPrimaryPressed,
							]}
						>
							<Text style={[styles.btnText, styles.btnPrimaryText]}>
								{t("consentView.close")}
							</Text>
						</Pressable>
					</View>
				</Pressable>
			</Pressable>
		</Modal>
	);
}

const css = StyleSheet.create({
	panel: {
		maxWidth: 600,
	},
	headerRow: {
		flexDirection: "row",
		alignItems: "center",
		gap: 14,
		paddingRight: 36,
		marginBottom: 16,
	},
	headerText: {
		flex: 1,
		gap: 2,
	},
	badge: {
		width: 44,
		height: 44,
		borderRadius: 22,
		backgroundColor: colors.accentSoft,
		alignItems: "center",
		justifyContent: "center",
	},
	scroll: {
		maxHeight: 420,
	},
	body: {
		gap: 14,
	},
	points: {
		gap: 6,
		padding: 14,
		borderRadius: radius.md,
		backgroundColor: colors.surfaceSoft,
	},
	signatureSection: {
		gap: 8,
	},
	signatureBox: {
		height: 160,
		borderWidth: 1,
		borderColor: colors.borderStrong,
		borderRadius: radius.md,
		backgroundColor: colors.surface,
		alignItems: "center",
		justifyContent: "center",
		padding: 12,
		overflow: "hidden",
	},
	signatureImage: {
		width: "100%",
		height: "100%",
	},
});
