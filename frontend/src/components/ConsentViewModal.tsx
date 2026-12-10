import { useEffect, useState } from "react";
import {
	Modal,
	Pressable,
	ScrollView,
	StyleSheet,
	Text,
	View,
} from "react-native";
import { colors, styles } from "../../styles";
import { fileUrl } from "../api/http";
import { t, useLanguage } from "../i18n";
import type { Patient } from "../types/organisation";
import { formatDate, fullName } from "../utils/format";
import AuthImage from "./AuthImage";
import Icon from "./Icon";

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
	const uiLanguage = useLanguage();
	const [imageError, setImageError] = useState(false);

	// biome-ignore lint/correctness/useExhaustiveDependencies: clears the image error when the modal opens or the signature changes.
	useEffect(() => {
		if (visible) setImageError(false);
	}, [visible, patient.consentSignature]);

	const signedAt = patient.consentDate ? formatDate(patient.consentDate) : "";
	const consentLanguage = patient.consentLanguage ?? uiLanguage;
	const langLabel = patient.consentLanguage
		? t("language.selfName", {}, consentLanguage)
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
					style={styles.dialogPanel}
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

					<View style={styles.iconHero}>
						<Icon name="shield" color={colors.textAccent} size={26} />
					</View>

					<Text style={[styles.h2, styles.dialogTitle]}>
						{t("consentCard.title")}
					</Text>
					<Text style={[styles.text, styles.small, styles.muted, css.subtitle]}>
						{fullName(patient)}
						{signedAt
							? ` · ${t("consentCard.signed", { date: signedAt })}`
							: ""}
						{langLabel ? ` · ${t("consentView.language")}: ${langLabel}` : ""}
					</Text>

					<ScrollView style={css.scroll} contentContainerStyle={styles.stack}>
						<View
							style={[
								styles.card,
								styles.cardPastel,
								styles.cardPad,
								css.points,
							]}
						>
							<Text style={[styles.text, styles.small]}>
								• {t("consent.point1", params, consentLanguage)}
							</Text>
							<Text style={[styles.text, styles.small]}>
								• {t("consent.point2", params, consentLanguage)}
							</Text>
							<Text style={[styles.text, styles.small]}>
								• {t("consent.point3", params, consentLanguage)}
							</Text>
							<Text style={[styles.text, styles.small]}>
								• {t("consent.point4", params, consentLanguage)}
							</Text>
						</View>

						<Text style={[styles.text, styles.small, styles.muted]}>
							{t("consent.fullText", params, consentLanguage)}
						</Text>

						<View style={styles.field}>
							<Text style={styles.fieldLabel}>
								{t("consentView.signature")}
							</Text>
							<View style={[styles.card, css.signatureBox]}>
								{signatureUri && !imageError ? (
									<AuthImage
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
	subtitle: {
		marginBottom: 16,
	},
	scroll: {
		maxHeight: 400,
	},
	points: {
		gap: 6,
		boxShadow: "none",
	},
	signatureBox: {
		height: 160,
		padding: 12,
		alignItems: "center",
		justifyContent: "center",
		boxShadow: "none",
	},
	signatureImage: {
		width: "100%",
		height: "100%",
	},
});
