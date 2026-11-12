// A short confirmation that shows at the top of the screen and goes away by
// itself, e.g. Rettelsen er gemt. The screen showing it removes it in onHide.
// Used on the journal screen after a correction is saved.
import { useEffect } from "react";
import { Text, View } from "react-native";
import { colors, styles } from "../../styles";
import Icon from "./Icon";

interface Props {
	title: string;
	text: string;
	/** Called after `duration`, so the parent can remove the message. */
	onHide: () => void;
	/** Milliseconds the message is shown. */
	duration?: number;
}

/** Short confirmation at the top of the screen, e.g. after saving a correction. */
export default function StatusMessage({
	title,
	text,
	onHide,
	duration = 4000,
}: Props) {
	useEffect(() => {
		const timer = setTimeout(onHide, duration);
		return () => clearTimeout(timer);
	}, [onHide, duration]);

	return (
		<View style={styles.statusMessage} accessibilityRole="alert">
			<View style={styles.statusMessageIcon}>
				<Icon name="check" size={18} color={colors.textInverse} />
			</View>
			<View>
				<Text style={styles.statusMessageTitle}>{title}</Text>
				<Text style={styles.statusMessageText}>{text}</Text>
			</View>
		</View>
	);
}
