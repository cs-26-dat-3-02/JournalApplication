// A segmented control: a row of tabs where one is chosen at a time, e.g.
// Samlet journal or Tidligere noteringer. Its look is the "seg" styles in
// styles.ts. Used on the journal screen and to pick field and period in the
// combined journal.
import { Pressable, View } from "react-native";
import { styles } from "../../styles";
import { Text } from "./Text";

interface Props<T extends string> {
	options: readonly T[];
	/** The text of an option, e.g. `(f) => t(`journalField.${f}`)`. */
	label: (value: T) => string;
	value: T;
	onChange: (value: T) => void;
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
			{options.map((o) => (
				<Pressable
					key={o}
					onPress={() => onChange(o)}
					accessibilityRole="tab"
					accessibilityState={{ selected: o === value }}
					style={[styles.segItem, o === value && styles.segItemOn]}
				>
					<Text style={[styles.segText, o === value && styles.segTextOn]}>
						{label(o)}
					</Text>
				</Pressable>
			))}
		</View>
	);
}
