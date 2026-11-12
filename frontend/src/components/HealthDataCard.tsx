import React, { useEffect, useMemo, useState } from "react"
import {
	Pressable,
	Text,
	View,
	type StyleProp,
	type ViewStyle,
} from "react-native"

import { Patient } from "../types/organisation"

import { colors, styles } from "../../styles"
import { H3, Dl, DlRow, DlLabel, DlDescription } from "./HTML"
import { CaveSvg, DiagnosisSvg, FlagSvg, LockSvg, MedicationSvg, PenSvg } from "./Svg"
import { Card, CardHead, CardBody, CardFooter } from "./Card"

import {
	HealthCategory,
} from "../types/organisation"

import {
	Id
} from "../types/common"

import { t } from "../i18n/index"

import { PatientOverviewMode } from "../screens/patients/PatientOverviewScreen"


// --------------------------------------------------------------------------
// Types
// --------------------------------------------------------------------------

type HealthCategoryEX = HealthCategory | "natural" | "other";


export interface HealthDataCardProps {
	patient: Patient,
	mode: PatientOverviewMode,
	lastUpdatedAt?: string,
	lastUpdatedBy?: string,
	onEditPress?: () => void,
	style?: StyleProp<ViewStyle>,
}

export interface HealthEntryEx {
	id: Id,
	category: HealthCategoryEX,
	name: string,
	description: string,
	important: boolean,
}


// --------------------------------------------------------------------------
// Config
// --------------------------------------------------------------------------

type CategoryConfig = {
	category: HealthCategoryEX,
	label: string,
	icon?: React.ReactNode,
};

const CATEGORY_CONFIG: CategoryConfig[] = [
	{
		category: "allergy",
		label: t("generic.allergies"),
		icon: <CaveSvg color={styles.dt.color} />,
	},
	{
		category: "diagnosis",
		label: t("patientHealthCard.diagnoses"),
		icon: <DiagnosisSvg color={styles.dt.color} />,
	},
	{
		category: "medication",
		label: t("patientHealthCard.medicin"),
		icon: <MedicationSvg color={styles.dt.color} />,
	},
	{
		category: "natural", label: t("generic.naturalMedication")
	},
	{
		category: "other", label: t("generic.other")
	},
];


// --------------------------------------------------------------------------
// Component
// --------------------------------------------------------------------------

export function HealthDataCard({
	patient,
	mode,
	lastUpdatedAt,
	lastUpdatedBy,
	onEditPress,
	style,
}: HealthDataCardProps) {
	// const [mode, setMode] = useState<PatientOverviewMode>(initialMode);

	// useEffect(() => {
	// 	setMode(initialMode);
	// }, [initialMode]);

	const groups = useMemo(
		() =>
			CATEGORY_CONFIG.map((cfg) => {
				let entries: HealthEntryEx[];

				if (cfg.category === "natural") {
					entries = patient.naturalRemedies
						? [{
							id: -1,
							category: cfg.category,
							name: patient.naturalRemedies,
							description: "",
							important: false,
						}]
						: [];
				} else if (cfg.category === "other") {
					entries = patient.other
						? [{
							id: -1,
							category: cfg.category,
							name: patient.other,
							description: "",
							important: false,
						}]
						: [];
				} else {
					entries = patient.healthEntries.filter(
						(e) => e.category === cfg.category
					);
				}

				return { ...cfg, entries };
			}).filter((g) => g.entries.length > 0),
		[patient],
	);

	if (mode === "NoConsent") {
		return (
			<Card style={[{ borderStyle: "dashed", borderColor: colors.accent }, style]}>
				<CardHead style={{ borderStyle: "dashed" }}>
					<H3>{t("patientHealthCard.title")}</H3>
					<LockSvg />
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
							style={({ pressed }) => [styles.btn, { width: "80%" }, styles.btnSecondary, pressed && styles.btnSecondaryPressed]}
						>
							<PenSvg />
							<Text style={styles.btnSecondaryText}>{t("patientHealthCard.fillData")}</Text>
						</Pressable>

					</View>
				</CardFooter>
			</Card>
		);
	}

	const showFooter = !!(lastUpdatedAt || lastUpdatedBy);

	return (
		<Card style={style}>

			<CardHead style={{ borderStyle: "dashed" }}>
				<H3>{t("patientHealthCard.title")}</H3>
				<Pressable
					accessibilityRole="button"
					accessibilityLabel="Rediger sundhedsdata"
					hitSlop={12}
					onPress={onEditPress}
					style={({ pressed }) => pressed && styles.btnSecondaryPressed}
				>
					<PenSvg />
				</Pressable>
			</CardHead>

			<CardBody>
				<Dl>
					{groups.map((group) => (
						<DlRow key={group.category}>
							<DlLabel>
								<View style={[styles.hlabel]}>
									{group.icon}<Text style={styles.dt}>{group.label}</Text>
								</View>
							</DlLabel >

							<DlDescription>
								{group.entries.map((entry) => (
									<EntryItem key={String(entry.id)} entry={entry} />
								))}
							</DlDescription>
						</DlRow >
					))}

				</Dl>
			</CardBody>

			<CardFooter>
				{
					showFooter && (
						<Text style={[styles.cardPad, styles.hviewSub]}>
							Sidst opdateret
							{lastUpdatedAt ? ` ${lastUpdatedAt}` : ""}
							{lastUpdatedBy ? ` af ${lastUpdatedBy}` : ""}
						</Text>
					)
				}
			</CardFooter>

		</Card>
	);
}

// --------------------------------------------------------------------------
// Subcomponents
// --------------------------------------------------------------------------

function EntryItem({ entry }: { entry: HealthEntryEx }) {
	return (
		<View >
			<View style={[styles.hview, styles.hlabel]}>
				<Text style={styles.hviewStrong}>{entry.name}</Text>
				{entry.important && <ImportantBadge />}
			</View>
			{entry.description !== "" && (
				<Text style={[styles.hviewSub, { marginBottom: 6 }]}>{entry.description}</Text>
			)}
		</View>
	);
}

function ImportantBadge() {
	return (
		<View style={[styles.chip, styles.chipActive, styles.hviewChip]}>
			<FlagSvg color={styles.chipActiveText.color} />
			<Text style={[styles.chipActiveText]}>{t("generic.important")}</Text>
		</View>
	);
}

export default HealthDataCard;
