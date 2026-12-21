// The bar at the top of the journal that says which patient it is: name,
// birth date, age, and the health entries marked important, with allergies as
// a Cave warning, so they are seen before every consultation. Used on the
// journal screen.
import { StyleSheet, View } from "react-native";
import { colors, styles } from "../../styles";
import { t } from "../i18n";
import type { PatientOverview } from "../types/organisation";
import { age, formatDate, fullName, initials } from "../utils/format";
import { healthIcons } from "./healthIcons";
import Icon from "./Icon";
import { Text } from "./Text";

interface Props {
	overview: PatientOverview;
}

/**
 * Bar at the top of the journal with the patient's name, birth date and age,
 * and the important health entries: allergies as a Cave warning, the rest with
 * the icon of their category, so a diagnosis can be told from a medicine.
 */
export default function PatientBar({ overview }: Props) {
	const { patient, importantEntries } = overview;
	const caves = importantEntries.filter((e) => e.category === "allergy");
	const others = importantEntries.filter((e) => e.category !== "allergy");
	return (
		<View style={styles.patientbar}>
			<View style={[styles.avatar, styles.avatarLarge, styles.avatarLight]}>
				<Text
					style={[
						styles.avatarText,
						styles.avatarTextLarge,
						styles.avatarTextLight,
					]}
				>
					{initials(patient)}
				</Text>
			</View>
			<View>
				<Text style={[styles.patientName, css.name]}>{fullName(patient)}</Text>
				<View style={styles.patientMeta}>
					<Text style={styles.patientMetaText}>
						{patient.dateOfBirth
							? `${formatDate(patient.dateOfBirth)} · ${t("patient.age", { age: age(patient.dateOfBirth) })}`
							: patient.phone}
					</Text>
				</View>
			</View>
			<View style={[styles.row, css.flags]}>
				{caves.map((e) => (
					<View key={e.id} style={styles.cave}>
						<Icon
							name={healthIcons[e.category]}
							size={16}
							color={colors.textWarning}
						/>
						<Text style={styles.caveText}>
							{t("patient.cave", { name: e.name })}
						</Text>
					</View>
				))}
				{others.map((e) => (
					<View key={e.id} style={css.important}>
						<Icon
							name={healthIcons[e.category]}
							size={16}
							color={colors.textAccent}
						/>
						<Text style={css.importantText}>{e.name}</Text>
					</View>
				))}
			</View>
		</View>
	);
}

const css = StyleSheet.create({
	flags: {
		flexShrink: 1,
	},
	name: {
		fontSize: 22,
		lineHeight: 28,
	},
	important: {
		flexDirection: "row",
		alignItems: "center",
		gap: 6,
		height: 32,
		paddingHorizontal: 12,
		borderRadius: 999,
		borderWidth: 1,
		borderColor: "rgba(233, 110, 0, 0.35)",
		backgroundColor: colors.accentSoft,
	},
	importantText: {
		fontSize: 13,
		fontWeight: "700",
		color: colors.textAccent,
	},
});
