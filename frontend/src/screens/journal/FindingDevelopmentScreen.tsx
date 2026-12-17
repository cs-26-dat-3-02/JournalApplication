// How one finding has developed: every registration of it, newest first, with
// its close-ups, text and the note it belongs to, and where it sits on the
// foot. Åbn notering goes back to that note.
//
// Open: http://localhost:8081/ → Tidligere noteringer → 09.10.2026 → a finding,
// e.g. Nedgroet negl, which has close-ups.
import { useEffect, useState } from "react";
import {
	ActivityIndicator,
	Pressable,
	ScrollView,
	StyleSheet,
	useWindowDimensions,
	View,
} from "react-native";
import { colors, styles } from "../../../styles";
import { getFindingHistory } from "../../api/findingAdministration";
import { getJournalHistory } from "../../api/journalAdministration";
import { getPatientOverview } from "../../api/patientAdministration";
import Chip, { registrationTones } from "../../components/Chip";
import CloseUps from "../../components/CloseUps";
import FootImage, { FootCloseUp } from "../../components/FootImage";
import Icon from "../../components/Icon";
import SymbolIcon from "../../components/SymbolIcon";
import { Text } from "../../components/Text";
import { t, tn } from "../../i18n";
import type { Id } from "../../types/common";
import type { FindingRegistration } from "../../types/finding";
import type { OverviewImage, Side } from "../../types/foot";
import type { JournalNote } from "../../types/journal";
import type { PatientOverview } from "../../types/organisation";
import { formatDate, fullName } from "../../utils/format";

interface Props {
	patientId: Id;
	findingId: Id;
	onBack: () => void;
	onOpenNote: (noteId: Id) => void;
}

/** One registration of the finding, with the note and overview image it belongs to. */
interface Entry {
	registration: FindingRegistration;
	note: JournalNote;
	image: OverviewImage | undefined;
}

interface Data {
	overview: PatientOverview;
	entries: Entry[];
}

/**
 * Fetches the overview, the notes and the finding's registrations at the same
 * time, and pairs each registration with its note and overview image.
 *
 * @param patientId - The patient the finding belongs to.
 * @param findingId - The finding to show.
 * @returns The overview for the patient bar, and one entry per registration,
 * newest first. A registration whose note is not found is left out.
 */
async function load(patientId: Id, findingId: Id): Promise<Data> {
	const [overview, notes, history] = await Promise.all([
		getPatientOverview(patientId),
		getJournalHistory(patientId),
		getFindingHistory(findingId),
	]);
	const entries = history.flatMap((r) => {
		const note = notes.find((n) => n.registrations.some((x) => x.id === r.id));
		if (!note) return [];
		const image = note.overviewImages.find((i) => i.id === r.overviewImageId);
		return [{ registration: r, note, image }];
	});
	return { overview, entries };
}

/** How a single finding has developed across the patient's journal notes. */
export default function FindingDevelopmentScreen({
	patientId,
	findingId,
	onBack,
	onOpenNote,
}: Props) {
	const { width } = useWindowDimensions();
	const [data, setData] = useState<Data | null>(null);
	const [error, setError] = useState(false);

	useEffect(() => {
		let active = true;
		load(patientId, findingId)
			.then((d) => active && setData(d))
			.catch(() => active && setError(true));
		return () => {
			active = false;
		};
	}, [patientId, findingId]);

	if (error || data?.entries.length === 0) {
		return (
			<View style={[styles.screen, styles.page]}>
				<Text style={[styles.text, styles.muted]}>
					{t("finding.loadError")}
				</Text>
			</View>
		);
	}

	if (data === null) {
		return (
			<View style={[styles.screen, styles.page]}>
				<ActivityIndicator color={colors.accent} />
			</View>
		);
	}

	const { overview, entries } = data;
	const latest = entries[0];
	const finding = latest.registration.finding;
	const active = finding.state === "active";
	const side: Side =
		overview.patient.feet.find((f) => f.id === finding.footId)?.side ?? "right";
	const narrow = width < 900;

	return (
		<View style={styles.screen}>
			<ScrollView>
				<View style={styles.page}>
					<Pressable onPress={onBack} accessibilityRole="link" style={css.back}>
						<Icon name="left" size={16} color={colors.textAccent} />
						<Text style={[styles.linkBtn, styles.small]}>
							{fullName(overview.patient)}
						</Text>
					</Pressable>

					<View style={styles.pageHead}>
						<View style={css.title}>
							<SymbolIcon
								icon={finding.symbolType.icon}
								size={56}
								resolved={!active}
							/>
							<View style={css.titleText}>
								<Text style={styles.h1}>{finding.symbolType.name}</Text>
								<Text style={[styles.text, styles.pageSub]}>
									{t(`finding.since.${finding.state}`, {
										placement: finding.placement,
										date: formatDate(finding.firstRegistered),
									})}{" "}
									· {tn("finding.registrations", entries.length)}
								</Text>
							</View>
						</View>
						{active ? (
							<Chip label={t("findingState.active")} tone="active" dot />
						) : (
							<Chip label={t("findingState.resolved")} tone="done" />
						)}
					</View>

					<View style={[css.layout, narrow && css.stacked]}>
						<View style={css.main}>
							<Text style={styles.label}>{t("finding.development")}</Text>
							{entries.map(({ registration: r, note, image }) => (
								<View
									key={r.id}
									style={[styles.card, styles.cardPad, css.entry]}
								>
									{r.closeUps.length > 0 ? (
										<CloseUps
											images={r.closeUps}
											title={`${finding.symbolType.name} · ${formatDate(note.createdDate)}`}
										/>
									) : (
										<FootCloseUp
											side={side}
											view={image?.view ?? finding.view}
											photo={image?.photo}
											position={r.position}
										/>
									)}
									<View style={css.entryBody}>
										<View style={styles.row}>
											<Text style={css.date}>
												{formatDate(note.createdDate)}
											</Text>
											<Chip
												label={t(`registration.history.${r.type}`)}
												tone={registrationTones[r.type]}
											/>
											<View style={styles.spacer} />
											<Pressable
												onPress={() => onOpenNote(note.id)}
												accessibilityRole="link"
											>
												<Text style={[styles.linkBtn, styles.small]}>
													{t("finding.openNote")}
												</Text>
											</Pressable>
										</View>
										<Text style={styles.text}>
											<Text style={css.strong}>{t("finding.objective")} </Text>
											{r.objective || t("finding.noObjective")}
										</Text>
										<Text style={styles.text}>
											<Text style={css.strong}>{t("finding.plan")} </Text>
											{r.treatmentPlan || t("finding.noPlan")}
										</Text>
										<Text style={[styles.xs, styles.muted]}>
											{t("finding.registeredBy", {
												name: fullName(note.author),
											})}
										</Text>
									</View>
								</View>
							))}
							<View style={styles.notice}>
								<Icon name="info" size={20} color={colors.textWarning} />
								<Text style={styles.noticeText}>{t("finding.notice")}</Text>
							</View>
						</View>

						<View
							style={[
								styles.card,
								styles.cardPad,
								css.side,
								narrow && css.sideStacked,
							]}
						>
							<Text style={[styles.label, css.sideLabel]}>
								{t("finding.placement", {
									foot: t(`side.${side}`),
									view: t(`view.${finding.view}`),
								})}
							</Text>
							<FootImage
								side={side}
								view={finding.view}
								photo={latest.image?.photo}
								width={300}
								markerSize={30}
								markers={[
									{
										key: String(finding.id),
										position: latest.registration.position,
										icon: finding.symbolType.icon,
										resolved: !active,
									},
								]}
							/>
						</View>
					</View>
				</View>
			</ScrollView>
		</View>
	);
}

const css = StyleSheet.create({
	back: {
		flexDirection: "row",
		alignItems: "center",
		alignSelf: "flex-start",
		gap: 4,
		marginBottom: 16,
	},
	title: {
		flexDirection: "row",
		alignItems: "center",
		flexShrink: 1,
		gap: 16,
	},
	titleText: {
		flexShrink: 1,
	},
	layout: {
		flexDirection: "row",
		alignItems: "flex-start",
		gap: 24,
	},
	stacked: {
		flexDirection: "column",
		alignItems: "stretch",
	},
	main: {
		flex: 1,
		gap: 16,
	},
	entry: {
		flexDirection: "row",
		gap: 18,
	},
	entryBody: {
		flex: 1,
		gap: 8,
	},
	date: {
		fontSize: 17,
		fontWeight: "700",
		color: colors.textStrong,
	},
	strong: {
		fontWeight: "700",
		color: colors.textStrong,
	},
	side: {
		width: 360,
		alignItems: "center",
	},
	sideStacked: {
		width: "100%",
	},
	sideLabel: {
		alignSelf: "flex-start",
		marginBottom: 14,
	},
});
