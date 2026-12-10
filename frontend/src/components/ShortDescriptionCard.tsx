import React from "react"
import {
	Pressable,
	StyleSheet,
	Text,
	View,
	type StyleProp,
	type ViewStyle,
} from "react-native"

import { styles } from "../../styles"
import { H2 } from "./HTML"
import { Card, } from "./Card"

import { t } from "../i18n/index"
import { formatDate } from "../utils/format"
import { patientConsent } from "../screens/patients/PatientOverviewScreen"


// --------------------------------------------------------------------------
// Types
// --------------------------------------------------------------------------

export interface ShortDescriptionCardProps {
	description: string,
	lastActivity: string,
	mode: patientConsent,
	style?: StyleProp<ViewStyle>,
}


// --------------------------------------------------------------------------
// Component
// --------------------------------------------------------------------------

export function ShortDescriptionCard({
	description,
	lastActivity,
	mode,
	style,
}: ShortDescriptionCardProps) {

	if (mode == "NoConsent")
		return (
			<>
				<View style={{ flexDirection: "row", justifyContent: "space-between" }}>
					<H2>{t("shortDescription.title")}</H2>
					<Text style={styles.hviewSub}>{lastActivity ? formatDate(lastActivity) : ""}</Text>
				</View>
				<Card style={[styles.cardPad, style]}>

					{description.trim() !== ""
						? <Text>{description}</Text>
						: <Text style={styles.fieldHint}>{t("shortDescription.empty")}</Text>}

				</Card>
			</>
		);
	return null;
}