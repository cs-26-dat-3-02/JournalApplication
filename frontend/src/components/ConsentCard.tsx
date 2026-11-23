import React from "react"
import {
	Pressable,
	StyleSheet,
	Text,
	View,
	type StyleProp,
	type ViewStyle,
} from "react-native"

import { colors, styles } from "../../styles"
import { H3 } from "./HTML"
import { DownloadSvg, PenSvg, ShieldSvg } from "./Svg"
import { Card, CardBody, CardFooter, CardHead } from "./Card"

import { t } from "../i18n/index"
import { patientConsent } from "../screens/patients/PatientOverviewScreen"


// --------------------------------------------------------------------------
// Types
// --------------------------------------------------------------------------

export interface ConsentCardProps {
	consent: patientConsent,
	signedAt: string,
	retentionYears: number,
	onViewPress?: () => void,
	onEditPress?: () => void,
	onExportPress?: () => void,
	style?: StyleProp<ViewStyle>,
}


// --------------------------------------------------------------------------
// Component
// --------------------------------------------------------------------------

export function ConsentCard({
	consent,
	signedAt,
	retentionYears,
	onViewPress,
	onEditPress,
	onExportPress,
	style,
}: ConsentCardProps) {

	if (consent == "Consented")
		return (
			<Card style={style}>
				<CardHead style={{ borderBottomWidth: 0 }}>
					<View style={{
						flexDirection: "row",
						alignItems: "center",
						gap: 12,
					}}>
						<View style={[styles.chip, {
							borderRadius: 22, width: 44,
							height: 44,
							backgroundColor: colors.accentSoft
						}]}>
							<ShieldSvg width={20} height={20} color={colors.accent} />
						</View>

						<View>
							<H3>{t("consentCard.title")}</H3>
							<Text style={styles.hviewSub}>
								{" " + t("consentCard.signed", { date: signedAt })}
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
							icon={<PenSvg />}
							label={t("consentCard.edit")}
							onPress={onEditPress}
						/>
						<ActionButton
							icon={<DownloadSvg />}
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

function ActionButton({
	icon,
	label,
	onPress,
}: {
	icon: React.ReactNode,
	label: string,
	onPress?: () => void,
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
			{icon}
			<Text style={[styles.btnSmText, styles.hviewStrong]}>{label}</Text>
		</Pressable>
	);
}