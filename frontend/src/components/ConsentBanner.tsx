import { Pressable, type StyleProp, View, type ViewStyle } from "react-native";
import { styles } from "../../styles";
import { t } from "../i18n/index";
import type { PatientConsent } from "../screens/patients/PatientOverviewScreen";
import { formatDate } from "../utils/format";
import Icon from "./Icon";
import { Text } from "./Text";

// --------------------------------------------------------------------------
// Types
// --------------------------------------------------------------------------

export interface ConsentBannerProps {
	patientName: string;
	deletionDate: string;
	consent: PatientConsent;
	onRequestConsent?: () => void;
	style?: StyleProp<ViewStyle>;
}

// --------------------------------------------------------------------------
// Component
// --------------------------------------------------------------------------

/**
 * Shows a warning that the patient has not consented, with the deletion date
 * and a button to ask for consent. Shows nothing once they have consented.
 */
export function ConsentBanner({
	patientName,
	deletionDate,
	consent,
	onRequestConsent,
	style,
}: ConsentBannerProps) {
	if (consent === "NoConsent")
		return (
			<View
				style={[styles.notice, styles.noticeWarn, { marginBottom: 16 }, style]}
				accessibilityRole="alert"
			>
				<View>
					<Icon name="lock" size={25} />
				</View>

				<View style={{ flex: 1, flexBasis: 280, gap: 2 }}>
					<Text style={styles.noticeText}>
						<Text style={[styles.noticeText, styles.noticeStrong]}>
							{t("consentBanner.title")}
						</Text>{" "}
						{t("consentBanner.description", { name: patientName })}
					</Text>
					<Text style={styles.fieldHint}>
						{t("consentBanner.deletion", { date: formatDate(deletionDate) })}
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
					<Icon name="phone" size={25} />
					<Text style={[styles.btnText, styles.btnPrimaryText]}>
						{t("consentBanner.requestConsent")}
					</Text>
				</Pressable>
			</View>
		);
	return null;
}
