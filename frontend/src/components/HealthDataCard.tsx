import { useMemo } from "react";
import { Pressable, type StyleProp, View, type ViewStyle } from "react-native";
import { colors, styles } from "../../styles";
import type { IconName } from "../assets/icons";
import { type TextKey, t } from "../i18n/index";
import type { PatientConsent } from "../screens/patients/PatientOverviewScreen";
import type { Id } from "../types/common";
import type { HealthCategory, Patient } from "../types/organisation";
import { Card, CardBody, CardFooter, CardHead } from "./Card";
import { Dl, DlDescription, DlLabel, DlRow, H3 } from "./HTML";
import { healthIcons } from "./healthIcons";
import Icon from "./Icon";
import { Text } from "./Text";

// --------------------------------------------------------------------------
// Types
// --------------------------------------------------------------------------

type HealthCategoryEx = HealthCategory | "natural" | "other";

export interface HealthDataCardProps {
	patient: Patient;
	consent: PatientConsent;
	lastUpdatedAt?: string;
	lastUpdatedBy?: string;
	onEditPress?: () => void;
	style?: StyleProp<ViewStyle>;
}

export interface HealthEntryEx {
	id?: Id;
	category: HealthCategoryEx;
	name: string;
	description: string;
	important: boolean;
}

// --------------------------------------------------------------------------
// Config
// --------------------------------------------------------------------------

type CategoryConfig = {
	category: HealthCategoryEx;
	label: TextKey;
	icon?: IconName;
};

const CATEGORY_CONFIG: CategoryConfig[] = [
	{
		category: "allergy",
		label: "patientHealthCard.allergies",
		icon: healthIcons.allergy,
	},
	{
		category: "diagnosis",
		label: "patientHealthCard.diagnoses",
		icon: healthIcons.diagnosis,
	},
	{
		category: "medication",
		label: "patientHealthCard.medicin",
		icon: healthIcons.medication,
	},
	{
		category: "natural",
		label: "patientHealthCard.naturalMedication",
	},
	{
		category: "other",
		label: "patientHealthCard.other",
	},
];

// --------------------------------------------------------------------------
// Component
// --------------------------------------------------------------------------

/**
 * Shows the patient's health data by category. Without consent it shows a
 * locked card with a button to fill it in.
 */
export function HealthDataCard({
	patient,
	consent,
	lastUpdatedAt,
	lastUpdatedBy,
	onEditPress,
	style,
}: HealthDataCardProps) {
	const groups = useMemo(
		() =>
			CATEGORY_CONFIG.map((cfg) => {
				let entries: HealthEntryEx[];

				if (cfg.category === "natural") {
					entries = patient.naturalRemedies
						? [
								{
									category: cfg.category,
									name: patient.naturalRemedies,
									description: "",
									important: false,
								},
							]
						: [];
				} else if (cfg.category === "other") {
					entries = patient.other
						? [
								{
									category: cfg.category,
									name: patient.other,
									description: "",
									important: false,
								},
							]
						: [];
				} else {
					entries = patient.healthEntries.filter(
						(e) => e.category === cfg.category,
					);
				}

				return { ...cfg, entries };
			}).filter((g) => g.entries.length > 0),
		[patient],
	);

	if (consent === "NoConsent") {
		return (
			<Card
				style={[{ borderStyle: "dashed", borderColor: colors.accent }, style]}
			>
				<CardHead style={{ borderStyle: "dashed" }}>
					<H3>{t("patientHealthCard.title")}</H3>
					<Icon name="lock" size={20} />
				</CardHead>

				<CardBody>
					<Text style={styles.fieldHint}>
						{t("patientHealthCard.missingConsent")}
					</Text>
				</CardBody>

				<CardFooter>
					<View style={{ alignItems: "center", paddingBottom: "3%" }}>
						<Pressable
							accessibilityRole="button"
							accessibilityLabel={t("patientHealthCard.fillData")}
							onPress={onEditPress}
							style={({ pressed }) => [
								styles.btn,
								{ width: "80%" },
								styles.btnSecondary,
								pressed && styles.btnSecondaryPressed,
							]}
						>
							<Icon name="edit" size={20} />
							<Text style={styles.btnSecondaryText}>
								{t("patientHealthCard.fillData")}
							</Text>
						</Pressable>
					</View>
				</CardFooter>
			</Card>
		);
	}

	const showFooter = !!(lastUpdatedAt || lastUpdatedBy);

	return (
		<Card style={style}>
			<CardHead>
				<H3>{t("patientHealthCard.title")}</H3>
				<Pressable
					accessibilityRole="button"
					accessibilityLabel={t("patientHealthCard.editData")}
					hitSlop={12}
					onPress={onEditPress}
					style={({ pressed }) => pressed && styles.btnSecondaryPressed}
				>
					<Icon name="edit" size={20} />
				</Pressable>
			</CardHead>

			<CardBody>
				<Dl>
					{groups.map((group) => (
						<DlRow key={group.category}>
							<DlLabel>
								<View style={[styles.hlabel]}>
									{group.icon && <Icon name={group.icon} size={20} />}
									<Text style={styles.dt}>{t(group.label)}</Text>
								</View>
							</DlLabel>

							<DlDescription>
								{group.entries.map((entry) => (
									<EntryItem key={String(entry.id)} entry={entry} />
								))}
							</DlDescription>
						</DlRow>
					))}
				</Dl>
				{groups.length === 0 && (
					<Text style={styles.fieldHint}>{t("patientHealthCard.empty")}</Text>
				)}
			</CardBody>

			<CardFooter>
				{showFooter && (
					<Text style={[styles.cardPad, styles.hviewSub]}>
						{t("patientHealthCard.latestActivity")}
						{lastUpdatedAt ? ` ${lastUpdatedAt}` : ""}
						{lastUpdatedBy
							? ` ${t("patientHealthCard.updatedBy", { name: lastUpdatedBy })}`
							: ""}
					</Text>
				)}
			</CardFooter>
		</Card>
	);
}

// --------------------------------------------------------------------------
// Subcomponents
// --------------------------------------------------------------------------

/** Shows one health entry with its name, description and an important badge if marked. */
function EntryItem({ entry }: { entry: HealthEntryEx }) {
	return (
		<View>
			<View style={[styles.hview, styles.hlabel]}>
				<Text style={styles.hviewStrong}>{entry.name}</Text>
				{entry.important && <ImportantBadge />}
			</View>
			{entry.description !== "" && (
				<Text style={[styles.hviewSub, { marginBottom: 6 }]}>
					{entry.description}
				</Text>
			)}
		</View>
	);
}

/** Shows the badge for an important health entry. */
function ImportantBadge() {
	return (
		<View style={[styles.chip, styles.chipActive, styles.hviewChip]}>
			<Icon name="flag" color={styles.chipActiveText.color} size={15} />
			<Text style={[styles.chipActiveText]}>
				{t("patientHealthCard.important")}
			</Text>
		</View>
	);
}

export default HealthDataCard;
