// A segmented control: a row of tabs where one is chosen at a time, e.g.
// Samlet journal or Tidligere noteringer. Its look is the "seg" styles in
// styles.ts. Used on the journal screen and to pick field and period in the
// combined journal.
import { Pressable, Text, View } from "react-native";
import { styles } from "../../styles";

interface Props<T extends string> {
	options: readonly string[];
	/** The text of an option, e.g. `(f) => t(`journalField.${f}`)`. */
	label: (value: number) => string;
	value: number;
	onChange: (value: number) => void;
}

/** Segmented control: a small row of mutually exclusive tabs. */
export default function Seg<T extends string>({
	options,
	label,
	value,
	onChange,
}: Props<T>) {
	return (
		<View style={styles.seg} accessibilityRole="tablist">
			{options.map((o, i) => (
				<Pressable
					key={o}
					onPress={() => onChange(i)}
					accessibilityRole="tab"
					accessibilityState={{ selected: o === options[value] }}
					style={[styles.segItem, o === options[value] && styles.segItemOn]}
				>
					<Text style={[styles.segText, o === options[value] && styles.segTextOn]}>
						{label(i)}
					</Text>
				</Pressable>
			))}
		</View>
	);
}
