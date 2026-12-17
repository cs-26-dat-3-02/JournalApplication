// One finding in a note's list of findings: its symbol, name, placement and
// what happened to it at this consultation, e.g. Nyt fund. Pressing it opens
// the finding's development.
//
// Open: http://localhost:8081/ → Tidligere noteringer → a note → Fund i denne
// notering.
import { Pressable, StyleSheet, View } from "react-native";
import { colors, shadows } from "../../../styles";
import Chip, { registrationTones } from "../../components/Chip";
import Icon from "../../components/Icon";
import SymbolIcon from "../../components/SymbolIcon";
import { Text } from "../../components/Text";
import { t } from "../../i18n";
import type { FindingRegistration } from "../../types/finding";

interface Props {
	registration: FindingRegistration;
	onPress: () => void;
}

/**
 * A finding registered in a note, with its symbol, placement and registration
 * type. Pressing it opens the finding's development.
 */
export default function FindingRow({ registration, onPress }: Props) {
	const { finding, type } = registration;
	return (
		<Pressable
			onPress={onPress}
			accessibilityRole="link"
			style={({ pressed }) => [css.row, pressed && css.rowPressed]}
		>
			<View style={css.symbol}>
				<SymbolIcon
					icon={finding.symbolType.icon}
					size={28}
					resolved={type === "resolved"}
				/>
			</View>
			<View style={css.body}>
				<View style={css.text}>
					<Text style={css.name}>{finding.symbolType.name}</Text>
					<Text style={css.where}>{finding.placement}</Text>
				</View>
				<Chip
					label={t(`registration.note.${type}`)}
					tone={registrationTones[type]}
				/>
			</View>
			<Icon name="chev" size={18} color={colors.textMuted} />
		</Pressable>
	);
}

const css = StyleSheet.create({
	row: {
		flexDirection: "row",
		alignItems: "center",
		gap: 12,
		paddingVertical: 12,
		paddingHorizontal: 14,
		borderWidth: 1,
		borderColor: colors.border,
		borderRadius: 14,
		backgroundColor: colors.surface,
	},
	rowPressed: {
		borderColor: colors.accent,
		boxShadow: shadows.current,
	},
	symbol: {
		alignItems: "center",
		justifyContent: "center",
		width: 36,
		height: 36,
	},
	body: {
		flex: 1,
		flexDirection: "row",
		flexWrap: "wrap",
		alignItems: "center",
		justifyContent: "space-between",
		gap: 8,
	},
	text: {
		flexShrink: 1,
		minWidth: 140,
	},
	name: {
		fontSize: 16,
		fontWeight: "700",
		color: colors.textStrong,
	},
	where: {
		fontSize: 14,
		color: colors.textMuted,
	},
});
