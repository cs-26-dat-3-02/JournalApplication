import React from "react"
import {
	Pressable,
	Text,
	View,
	type StyleProp,
	type ViewStyle,
} from "react-native"

import { colors, styles } from "../../styles"
import { LockSvg, PhoneSvg } from "./Svg"

import { t } from "../i18n/index"

import { PatientOverviewMode } from "../screens/patients/PatientOverviewScreen"
import { formatDate } from "../utils/format"


// --------------------------------------------------------------------------
// Types
// --------------------------------------------------------------------------

export interface ConsentBannerProps {
	patientName: string,
	deletionDate: string,
	mode: PatientOverviewMode,
	onRequestConsent?: () => void,
	style?: StyleProp<ViewStyle>,
}


// --------------------------------------------------------------------------
// Component
// --------------------------------------------------------------------------

export function ConsentBanner({
	patientName,
	deletionDate,
	mode,
	onRequestConsent,
	style,
}: ConsentBannerProps) {
	if (mode === "NoConsent")
		return (
			<View style={[styles.notice, styles.noticeWarn, { marginBottom: 16 }, style]} accessibilityRole="alert">
				<View>
					<LockSvg />
				</View>

				<View style={{ flex: 1, flexBasis: 280, gap: 2, }}>
					<Text style={styles.noticeText}>
						<Text style={[styles.noticeText, styles.noticeStrong]}>{t("consentBanner.title")}</Text>{" "}
						{t("consentBanner.description", { name: patientName })}
					</Text>
					<Text style={styles.fieldHint}>
						{t("consentBanner.deletion", { date: formatDate(deletionDate)})}
					</Text>
				</View>

				<Pressable
					accessibilityRole="button"
					accessibilityLabel={t("consentBanner.requestConsent")}
					onPress={onRequestConsent}
					style={({ pressed }) => [
						styles.btn,
						styles.btnPrimary,
						pressed && styles.btnPrimaryPressed,
					]}
				>
					<PhoneSvg color={colors.textInverse} />
					<Text style={[styles.btnText, styles.btnPrimaryText]}>{t("consentBanner.requestConsent")}</Text>
				</Pressable>
			</View>
		);
	return null;
}