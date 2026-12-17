import { useMemo } from "react";
import { Pressable, type StyleProp, type ViewStyle } from "react-native";
import { styles } from "../../styles";
import { type TextKey, t } from "../i18n/index";
import type { PatientConsent } from "../screens/patients/PatientOverviewScreen";
import type { Patient } from "../types/organisation";
import { formatDate } from "../utils/format";
import { Card, CardBody, CardHead } from "./Card";
import { Dl, DlDescription, DlLabel, DlRow, H3 } from "./HTML";
import Icon from "./Icon";
import { Text } from "./Text";

// --------------------------------------------------------------------------
// Types
// --------------------------------------------------------------------------

export interface StamdataCardProps {
	patient: Patient;
	consent: PatientConsent;
	onEditPress?: () => void;
	style?: StyleProp<ViewStyle>;
}

type Row = {
	key: string;
	showNoConsent: boolean;
	label: TextKey;
	value: string;
};

// --------------------------------------------------------------------------
// Helpers
// --------------------------------------------------------------------------

const EMPTY = "–";

/**
 * Turns an empty value into a dash.
 *
 * @param value - The value.
 * @returns The trimmed value, or `–` if it is empty.
 */
function orDash(value?: string | null): string {
	const v = value?.trim();
	return v ? v : EMPTY;
}

// --------------------------------------------------------------------------
// Component
// --------------------------------------------------------------------------

/**
 * Shows the patient's master data with an edit button. Without consent only
 * name and phone are shown.
 */
export function MasterDataCard({
	patient,
	consent,
	onEditPress,
	style,
}: StamdataCardProps) {
	const rows = useMemo<Row[]>(
		() => [
			{
				key: "name",
				showNoConsent: true,
				label: "masterDataCard.name",
				value: orDash(`${patient.firstName} ${patient.lastName}`),
			},
			{
				key: "phone",
				showNoConsent: true,
				label: "masterDataCard.phone",
				value: orDash(patient.phone),
			},
			{
				key: "email",
				showNoConsent: false,
				label: "masterDataCard.email",
				value: orDash(patient.email),
			},
			{
				key: "address",
				showNoConsent: false,
				label: "masterDataCard.address",
				value: orDash(patient.address),
			},
			{
				key: "occupation",
				showNoConsent: false,
				label: "masterDataCard.occupation",
				value: orDash(patient.occupation),
			},
			{
				key: "birthDate",
				showNoConsent: false,
				label: "masterDataCard.birthDate",
				value: patient.dateOfBirth
					? orDash(formatDate(patient.dateOfBirth))
					: "",
			},
		],
		[patient],
	);

	return (
		<Card style={style}>
			<CardHead>
				<H3>
					{consent === "Consented"
						? t("masterDataCard.title")
						: t("masterDataCard.noConsentTitle")}
				</H3>
				<Pressable
					accessibilityRole="button"
					accessibilityLabel={t("masterDataCard.edit")}
					hitSlop={12}
					onPress={onEditPress}
					style={({ pressed }) => pressed && styles.btnSecondaryPressed}
				>
					<Icon name="edit" size={20} />
				</Pressable>
			</CardHead>

			<CardBody>
				<Dl>
					{rows
						.filter((e) => {
							if (consent === "NoConsent" && e.showNoConsent) return e;
							else if (consent === "Consented") return e;
							return null;
						})
						.map((row) => (
							<DlRow key={row.key}>
								<DlLabel>
									<Text style={styles.dt}>{t(row.label)}</Text>
								</DlLabel>

								<DlDescription>
									<Text style={styles.dd}>{orDash(row.value)}</Text>
								</DlDescription>
							</DlRow>
						))}
				</Dl>
			</CardBody>
		</Card>
	);
}
