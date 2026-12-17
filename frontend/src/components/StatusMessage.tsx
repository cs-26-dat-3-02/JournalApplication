// A short confirmation that shows at the top of the screen and goes away by
// itself, e.g. Rettelsen er gemt. The screen showing it removes it in onHide.
// Used on the journal screen after a correction is saved.
import { useEffect } from "react";
import { View } from "react-native";
import { colors, styles } from "../../styles";
import Icon from "./Icon";
import { Text } from "./Text";

interface Props {
	title: string;
	text?: string;
	/** Called after `duration`, so the parent can remove the message. */
	onHide: () => void;
	/** Milliseconds the message is shown. */
	duration?: number;
	/** Visual variant; defaults to `"success"`. */
	variant?: "success" | "error";
}

/** Short confirmation or alert at the top of the screen. */
export default function StatusMessage({
	title,
	text = "",
	onHide,
	duration = 4000,
	variant = "success",
}: Props) {
	useEffect(() => {
		const timer = setTimeout(onHide, duration);
		return () => clearTimeout(timer);
	}, [onHide, duration]);

	const isError = variant === "error";
	const showSubtitle = Boolean(text) && text !== title;

	return (
		<View style={styles.statusMessage} accessibilityRole="alert">
			<View
				style={[
					styles.statusMessageIcon,
					isError && {
						backgroundColor: colors.surfaceWarning,
						borderWidth: 1,
						borderColor: colors.borderWarning,
					},
				]}
			>
				<Icon
					name={isError ? "alert" : "check"}
					size={18}
					color={isError ? colors.textWarning : colors.textInverse}
				/>
			</View>
			<View>
				<View>
					<Text style={styles.statusMessageTitle}>{title}</Text>
					{showSubtitle ? (
						<Text style={styles.statusMessageText}>{text}</Text>
					) : null}
				</View>
			</View>
		</View>
	);
}
