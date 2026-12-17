import { type StyleProp, View, type ViewStyle } from "react-native";
import { styles } from "../../styles";
import { t } from "../i18n/index";
import type { PatientConsent } from "../screens/patients/PatientOverviewScreen";
import { formatDate } from "../utils/format";
import { Card } from "./Card";
import { H2 } from "./HTML";
import { Text } from "./Text";

// --------------------------------------------------------------------------
// Types
// --------------------------------------------------------------------------

export interface ShortDescriptionCardProps {
	description: string;
	lastActivity: string;
	mode: PatientConsent;
	style?: StyleProp<ViewStyle>;
}

// --------------------------------------------------------------------------
// Component
// --------------------------------------------------------------------------

/**
 * Shows the patient's short description and last activity. Only shown when the
 * patient has not consented.
 */
export function ShortDescriptionCard({
	description,
	lastActivity,
	mode,
	style,
}: ShortDescriptionCardProps) {
	if (mode === "NoConsent")
		return (
			<>
				<View style={{ flexDirection: "row", justifyContent: "space-between" }}>
					<H2>{t("shortDescription.title")}</H2>
					<Text style={styles.hviewSub}>
						{lastActivity ? formatDate(lastActivity) : ""}
					</Text>
				</View>
				<Card style={[styles.cardPad, style]}>
					{description.trim() !== "" ? (
						<Text>{description}</Text>
					) : (
						<Text style={styles.fieldHint}>{t("shortDescription.empty")}</Text>
					)}
				</Card>
			</>
		);
	return null;
}
