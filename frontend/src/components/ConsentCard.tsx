import { Pressable, type StyleProp, View, type ViewStyle } from "react-native";
import { colors, styles } from "../../styles";
import type { IconName } from "../assets/icons";
import { t } from "../i18n/index";
import type { PatientConsent } from "../screens/patients/PatientOverviewScreen";
import { Card, CardBody, CardHead } from "./Card";
import { H3 } from "./HTML";
import Icon from "./Icon";
import { Text } from "./Text";

// --------------------------------------------------------------------------
// Types
// --------------------------------------------------------------------------

export interface ConsentCardProps {
	consent: PatientConsent;
	signedAt: string;
	retentionYears: number;
	onViewPress?: () => void;
	onEditPress?: () => void;
	onExportPress?: () => void;
	style?: StyleProp<ViewStyle>;
}

// --------------------------------------------------------------------------
// Component
// --------------------------------------------------------------------------

/**
 * Shows the patient's consent with buttons to view, edit and export it. Shows
 * nothing without consent.
 */
export function ConsentCard({
	consent,
	signedAt,
	retentionYears,
	onViewPress,
	onEditPress,
	onExportPress,
	style,
}: ConsentCardProps) {
	if (consent === "Consented")
		return (
			<Card style={style}>
				<CardHead style={{ borderBottomWidth: 0 }}>
					<View
						style={{
							flexDirection: "row",
							alignItems: "center",
							gap: 12,
						}}
					>
						<View
							style={[
								styles.chip,
								{
									borderRadius: 22,
									width: 44,
									height: 44,
									backgroundColor: colors.accentSoft,
								},
							]}
						>
							<Icon name="shield" size={30} />
						</View>

						<View>
							<H3>{t("consentCard.title")}</H3>
							<Text style={styles.hviewSub}>
								{` ${t("consentCard.signed", { date: signedAt })}`}
							</Text>
						</View>
					</View>
					<Pressable
						accessibilityRole="link"
						accessibilityLabel={t("consentCard.view")}
						hitSlop={12}
						onPress={onViewPress}
						style={({ pressed }) => pressed && styles.btnSecondaryPressed}
					>
						<Text style={styles.linkBtn}>{t("consentCard.view")}</Text>
					</Pressable>
				</CardHead>
				<CardBody style={{ paddingTop: 0, gap: 12 }}>
					<Text style={[styles.hviewSub]}>
						{t("consentCard.retention", { years: retentionYears })}
					</Text>

					<View style={[{ flexDirection: "row", flexWrap: "wrap" }]}>
						<ActionButton
							icon={"edit"}
							label={t("consentCard.edit")}
							onPress={onEditPress}
						/>
						<ActionButton
							icon={"download"}
							label={t("consentCard.export")}
							onPress={onExportPress}
						/>
					</View>
				</CardBody>
			</Card>
		);
	return null;
}

// --------------------------------------------------------------------------
// Subcomponents
// --------------------------------------------------------------------------

/** Shows a small button with an icon and a label. */
function ActionButton({
	icon,
	label,
	onPress,
}: {
	icon: IconName;
	label: string;
	onPress?: () => void;
}) {
	return (
		<Pressable
			accessibilityRole="button"
			accessibilityLabel={label}
			onPress={onPress}
			style={({ pressed }) => [
				styles.btn,
				styles.btnSecondary,
				styles.btnSm,
				{ marginRight: 6 },
				pressed && styles.btnSecondaryPressed,
			]}
		>
			<Icon name={icon} size={20} />
			<Text style={[styles.btnSmText, styles.hviewStrong]}>{label}</Text>
		</Pressable>
	);
}
