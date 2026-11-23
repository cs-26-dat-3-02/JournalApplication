import React from "react"
import {
	StyleSheet,
	Text,
	View,
	type StyleProp,
	type ViewStyle,
} from "react-native"

import { colors, styles } from "../../styles"
import { H2 } from "./HTML"
import { LockSvg } from "./Svg"

import { t } from "../i18n/index"


// --------------------------------------------------------------------------
// Types
// --------------------------------------------------------------------------

export interface RequireConsentCardProps {
  label: string,
	style?: StyleProp<ViewStyle>,
  children: string,
}


// --------------------------------------------------------------------------
// Component
// --------------------------------------------------------------------------

export function RequireConsentCard({label, style, children }: RequireConsentCardProps) {
	return (
		<View style={[style, {gap: 8}]}>

      <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
        <H2>{label}</H2>

				<View style={styles.cave}>
					<LockSvg width={14} height={14} color={colors.textMuted} />
					<Text style={styles.caveText}>{t("RequireConsentCard.requiresConsent")}</Text>
				</View>
      </View>

			<View style={local.panel}>
				<LockSvg width={28} height={28} color={colors.textMuted} />
				<Text style={[styles.small, styles.muted, {textAlign: "center"}]}>{children}</Text>
			</View>
		</View>
	);
}


// --------------------------------------------------------------------------
// Styles
// --------------------------------------------------------------------------


const local = StyleSheet.create({
	header: {
		flexDirection: "row",
		alignItems: "center",
		justifyContent: "space-between",
		gap: 12,
		marginBottom: 12,
	},
	panel: {
		alignItems: "center",
		justifyContent: "center",
		gap: 16,
		paddingVertical: 32,
		paddingHorizontal: 20,
		borderRadius: 16,
		borderWidth: 1,
		borderStyle: "dashed",
		borderColor: "#D9D9D9",
		backgroundColor: "#F2F2F0",
	},
});
