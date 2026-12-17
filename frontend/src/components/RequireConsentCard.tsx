import { type StyleProp, StyleSheet, View, type ViewStyle } from "react-native";
import { styles } from "../../styles";
import { t } from "../i18n/index";
import { H2 } from "./HTML";
import Icon from "./Icon";
import { Text } from "./Text";

// --------------------------------------------------------------------------
// Types
// --------------------------------------------------------------------------

export interface RequireConsentCardProps {
	label: string;
	style?: StyleProp<ViewStyle>;
	children: string;
}

// --------------------------------------------------------------------------
// Component
// --------------------------------------------------------------------------

/** Shows a section that is locked until the patient consents, with a short text why. */
export function RequireConsentCard({
	label,
	style,
	children,
}: RequireConsentCardProps) {
	return (
		<View style={[style, { gap: 8 }]}>
			<View style={{ flexDirection: "row", justifyContent: "space-between" }}>
				<H2>{label}</H2>

				<View style={styles.cave}>
					<Icon name="lock" size={25} />
					<Text style={styles.caveText}>
						{t("RequireConsentCard.requiresConsent")}
					</Text>
				</View>
			</View>

			<View style={local.panel}>
				<Icon name="lock" size={38} />
				<Text style={[styles.small, styles.muted, { textAlign: "center" }]}>
					{children}
				</Text>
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
