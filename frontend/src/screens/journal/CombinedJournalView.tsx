// The Samlet journal tab: one field's text from every approved note, oldest
// first, so it reads as the course of treatment. The field and the period are
// chosen at the top, and pressing a date opens that note in Tidligere
// noteringer. Drafts are not shown.
//
// Open: http://localhost:8081/ shows it first, with Subjektiv and Alle datoer. // TODO: this comment might become outdated, when more merges.
import { useEffect, useState } from "react";
import {
	ActivityIndicator,
	Pressable,
	StyleSheet,
	Text,
	useWindowDimensions,
	View,
} from "react-native";
import { colors, styles } from "../../../styles";
import { getCombinedJournal } from "../../api/journalAdministration";
import Chip from "../../components/Chip";
import Seg from "../../components/Seg";
import { t, tn } from "../../i18n";
import type { Id, JournalField } from "../../types/common";
import type { JournalNote, JournalPeriod } from "../../types/journal";
import { formatDate, fullName, journalFields } from "../../utils/format";
import { CorrectedText, fieldCorrections } from "./CorrectedText";

const periods: JournalPeriod[] = ["all", "lastThreeMonths", "lastYear"];

interface Props {
	patientId: Id;
	onOpenNote: (noteId: Id) => void;
}

// TODO: Missing topbar, needs to be implemented when it gets merged.
/**
 * The combined journal tab: one field's text from every approved note in the
 * period, oldest first, so it reads as the course of treatment. Pressing an
 * entry opens its note.
 */
export default function CombinedJournalView({ patientId, onOpenNote }: Props) {
	const { width } = useWindowDimensions();
	const [field, setField] = useState<JournalField>("subjective");
	const [period, setPeriod] = useState<JournalPeriod>("all");
	const [notes, setNotes] = useState<JournalNote[] | null>(null);
	const [error, setError] = useState(false);

	useEffect(() => {
		let active = true;
		setNotes(null);
		setError(false);
		getCombinedJournal(patientId, field, period)
			.then((n) => active && setNotes(n))
			.catch(() => active && setError(true));
		return () => {
			active = false;
		};
	}, [patientId, field, period]);

	const narrow = width < 700;

	return (
		<View style={styles.stack}>
			<View style={css.toolbar}>
				<Seg
					options={journalFields}
					label={(f) => t(`journalField.${f}`)}
					value={field}
					onChange={setField}
				/>
				<Seg
					options={periods}
					label={(p) => t(`period.${p}`)}
					value={period}
					onChange={setPeriod}
				/>
			</View>

			<View style={styles.card}>
				<View style={styles.cardHead}>
					<Text style={styles.h3}>
						{t("combined.heading", { field: t(`journalField.${field}`) })}
					</Text>
					{notes && (
						<Text style={[styles.small, styles.muted]}>
							{tn("combined.count", notes.length)}
						</Text>
					)}
				</View>
				<View style={css.body}>
					{error && (
						<Text style={[styles.text, styles.muted, css.pad]}>
							{t("journal.loadError")}
						</Text>
					)}
					{!error && notes === null && (
						<ActivityIndicator color={colors.accent} style={css.pad} />
					)}
					{notes?.length === 0 && (
						<Text style={[styles.text, styles.muted, css.pad]}>
							{t("combined.empty")}
						</Text>
					)}
					{notes?.map((n, i) => (
						<View
							key={n.id}
							style={[
								styles.entry,
								i === 0 && styles.entryFirst,
								narrow && css.entryNarrow,
							]}
						>
							<View
								style={[styles.entryWhen, css.when, narrow && css.whenNarrow]}
							>
								<Pressable
									onPress={() => onOpenNote(n.id)}
									accessibilityRole="link"
								>
									<Text style={[styles.linkBtn, css.date]}>
										{formatDate(n.createdDate)}
									</Text>
								</Pressable>
								<Text style={[styles.xs, styles.muted]}>
									{t(`noteTitle.${n.title}`)} · {fullName(n.author)}
								</Text>
								{fieldCorrections(n, field).length > 0 && (
									<Chip label={t("note.corrected")} tone="draft" />
								)}
							</View>
							<CorrectedText note={n} field={field} style={styles.entryText} />
						</View>
					))}
				</View>
			</View>

			<Text style={[styles.small, styles.muted]}>{t("combined.readOnly")}</Text>
		</View>
	);
}

const css = StyleSheet.create({
	toolbar: {
		flexDirection: "row",
		flexWrap: "wrap",
		justifyContent: "space-between",
		gap: 12,
	},
	body: {
		paddingHorizontal: 24,
		paddingBottom: 4,
	},
	pad: {
		paddingVertical: 24,
	},
	entryNarrow: {
		flexDirection: "column",
		gap: 8,
	},
	when: {
		gap: 4,
	},
	whenNarrow: {
		width: "100%",
	},
	date: {
		fontSize: 16,
	},
});
