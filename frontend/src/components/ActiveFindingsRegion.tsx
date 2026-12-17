import { useState } from "react";
import {
	Pressable,
	type StyleProp,
	StyleSheet,
	View,
	type ViewStyle,
} from "react-native";
import { colors, styles } from "../../styles";
import { t, tn } from "../i18n/index";
import type { PatientConsent } from "../screens/patients/PatientOverviewScreen";
import type { Finding } from "../types/finding";
import type { JournalNote } from "../types/journal";
import { formatDate } from "../utils/format";
import { H2, H3 } from "./HTML";
import Icon from "./Icon";
import { RequireConsentCard } from "./RequireConsentCard";
import SymbolIcon from "./SymbolIcon";
import { Text } from "./Text";

// --------------------------------------------------------------------------
// Types
// --------------------------------------------------------------------------

export interface ActiveFindingsProps {
	journalHistory: JournalNote[] | null;
	consent: PatientConsent;
	onFindingPress?: (finding: Finding) => void;
	style?: StyleProp<ViewStyle>;
}

// --------------------------------------------------------------------------
// Component
// --------------------------------------------------------------------------

/**
 * Shows the patient's active findings as cards and the resolved ones in a list
 * you can fold. Without consent it shows a locked card.
 */
export function ActiveFindingsRegion({
	journalHistory,
	consent,
	onFindingPress,
	style,
}: ActiveFindingsProps) {
	const [resolvedOpen, setResolvedOpen] = useState(true);

	if (consent === "NoConsent") {
		return (
			<RequireConsentCard label={t("activeFindings.title")}>
				{t("activeFindings.missingConsent")}
			</RequireConsentCard>
		);
	}

	const notes = journalHistory ?? [];

	const findings = [
		...new Map(
			notes
				.flatMap((n) => n.registrations)
				.reverse()
				.map((r) => [String(r.finding.id), r.finding] as const),
		).values(),
	];

	const active = findings.filter((f) => f.state === "active");
	const resolved = findings.filter((f) => f.state === "resolved");

	return (
		<View style={[styles.stack, style]}>
			<View style={styles.row}>
				<H2>{t("activeFindings.title")}</H2>

				{journalHistory !== null && (
					<View style={[styles.chip, styles.chipOutline]}>
						<Text style={styles.chipText}>
							{resolved.length > 0
								? t("activeFindings.countsWithResolved", {
										active: active.length,
										resolved: resolved.length,
									})
								: t("activeFindings.counts", { active: active.length })}
						</Text>
					</View>
				)}
			</View>

			{journalHistory !== null && findings.length === 0 && (
				<View style={styles.empty}>
					<Icon name="noFindings" size={35} />
					<H3>{t("activeFindings.emptyTitle")}</H3>
					<Text style={[styles.text, styles.small, styles.emptyText]}>
						{t("activeFindings.emptyDescription")}
					</Text>
				</View>
			)}

			{active.length > 0 && (
				<View style={[styles.row, css.grid]}>
					{active.map((f) => (
						<FindingCard
							key={String(f.id)}
							finding={f}
							notes={notes}
							onPress={onFindingPress}
						/>
					))}
				</View>
			)}

			{resolved.length > 0 && (
				<View style={[styles.card, styles.cardPad, styles.stack]}>
					<Pressable
						style={styles.hlabel}
						onPress={() => setResolvedOpen(!resolvedOpen)}
						accessibilityRole="button"
						accessibilityState={{ expanded: resolvedOpen }}
					>
						<Text style={[styles.xs, styles.muted]}>
							{resolvedOpen ? "▼" : "▶"}
						</Text>
						<Text style={styles.hviewStrong}>
							{t("activeFindings.resolvedCount", { count: resolved.length })}
						</Text>
					</Pressable>

					{resolvedOpen && (
						<View style={[styles.row, css.grid]}>
							{resolved.map((f) => (
								<FindingCard
									key={String(f.id)}
									finding={f}
									notes={notes}
									resolved
									onPress={onFindingPress}
									width={220}
								/>
							))}
						</View>
					)}
				</View>
			)}
		</View>
	);
}

// --------------------------------------------------------------------------
// Subcomponents
// --------------------------------------------------------------------------

/** Shows one finding with the latest notes on it and a link to see how it has developed. */
function FindingCard({
	finding,
	notes,
	resolved,
	width = 240,
	height = 320,
	onPress,
}: {
	finding: Finding;
	notes: JournalNote[];
	resolved?: boolean;
	width?: number;
	height?: number;
	onPress?: (finding: Finding) => void;
}) {
	// Notes where the finding is registered, newest first.
	const found = notes.filter((n) =>
		n.registrations.some((r) => r.finding.id === finding.id),
	);
	const latestNote = found[0];
	const latest = latestNote.registrations.find(
		(r) => r.finding.id === finding.id,
	);
	if (!latest) return null;
	const since = formatDate(finding.firstRegistered);
	const resolvedOn = formatDate(
		latestNote.approvedDate ?? latestNote.createdDate,
	);

	return (
		<Pressable
			accessibilityRole={onPress ? "button" : undefined}
			onPress={() => onPress?.(finding)}
		>
			<View
				style={[
					styles.card,
					styles.cardPad,
					styles.stack,
					css.card,
					resolved && css.cardResolved,
					{ width: width, height: height },
				]}
			>
				<View style={css.cardHead}>
					{finding.symbolType.icon ? (
						<SymbolIcon
							icon={finding.symbolType.icon}
							size={40}
							resolved={resolved}
						/>
					) : (
						<Icon name="alert" size={20} />
					)}

					<View style={css.cardHeadText}>
						<H3>{finding.symbolType.name}</H3>
						{resolved && (
							<Text style={[styles.small, styles.hviewStrong, styles.muted]}>
								{t("activeFindings.resolvedOnDate", { date: resolvedOn })}
							</Text>
						)}
						<Text style={[styles.small, styles.muted]}>
							{finding.placement}
						</Text>
					</View>
				</View>

				<View>
					{latest.objective !== "" && (
						<Text style={styles.text}>
							<Text style={styles.hviewStrong}>
								{t("activeFindings.latest")}:{" "}
							</Text>
							{latest.objective}
						</Text>
					)}
					{latest.treatmentPlan !== "" && (
						<Text style={styles.text}>
							<Text style={styles.hviewStrong}>
								{t("activeFindings.plan")}:{" "}
							</Text>
							{latest.treatmentPlan}
						</Text>
					)}
				</View>

				<Text style={[styles.xs, styles.muted]}>
					{resolved
						? t("activeFindings.activeFromTo", { from: since, to: resolvedOn })
						: t("activeFindings.activeSince", { date: since })}
					{" · "}
					{tn("finding.registrations", found.length)}
					{" · "}
					<Text>{t("activeFindings.seeProgress")} →</Text>
				</Text>
			</View>
		</Pressable>
	);
}

// --------------------------------------------------------------------------
// Styles
// --------------------------------------------------------------------------

const css = StyleSheet.create({
	grid: { alignItems: "stretch", gap: 16 },
	card: { maxWidth: "100%" },
	cardResolved: { backgroundColor: colors.surfaceNeutral },
	cardHead: { flexDirection: "row", gap: 12 },
	icon: { width: 28, height: 28 },
	iconResolved: { opacity: 0.5 },
	cardHeadText: { flex: 1, gap: 2 },
});
