// A chip is the small rounded label with a short text, also called a badge or
// pill, e.g. Godkendt or Kladde on a note, Rettet on a corrected field, and Nyt
// fund on a registration. Its look is the "Chips" section in styles.ts; this
// component puts the right styles together, so no screen has to. Used in the
// combined journal, a note, its list of findings and a finding's development.
import { type TextStyle, View, type ViewStyle } from "react-native";
import { colors, styles } from "../../styles";
import type { RegistrationType } from "../types/finding";
import { Text } from "./Text";

/** Colour of a chip. `plain` is neutral; the others match a state, e.g. `draft`. */
export type ChipTone =
	| "plain"
	| "active"
	| "done"
	| "draft"
	| "approved"
	| "new";

/** The `styles.ts` variant of each tone: the box style and its text style. */
const tones: Record<ChipTone, [ViewStyle | null, TextStyle | null]> = {
	plain: [null, null],
	active: [styles.chipActive, styles.chipActiveText],
	done: [styles.chipDone, styles.chipDoneText],
	draft: [styles.chipDraft, styles.chipDraftText],
	approved: [styles.chipApproved, styles.chipApprovedText],
	new: [styles.chipNew, styles.chipNewText],
};

/** The chip colour of each registration type. */
export const registrationTones: Record<RegistrationType, ChipTone> = {
	first: "new",
	continued: "active",
	resolved: "done",
	recurred: "active",
};

interface Props {
	label: string;
	tone?: ChipTone;
	/** Shows a dot in the accent colour before the label. */
	dot?: boolean;
}

/** Small rounded label, e.g. a note's state or a registration type. */
export default function Chip({ label, tone = "plain", dot = false }: Props) {
	const [box, text] = tones[tone];
	return (
		<View style={[styles.chip, box]}>
			{dot && (
				<View style={[styles.chipDot, { backgroundColor: colors.accent }]} />
			)}
			<Text style={[styles.chipText, text]}>{label}</Text>
		</View>
	);
}
