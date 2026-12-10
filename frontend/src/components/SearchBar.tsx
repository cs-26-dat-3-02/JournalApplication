import { useState } from "react";
import { TextInput, type TextStyle, View } from "react-native";
import { colors, styles } from "../../styles";
import Icon from "./Icon";

interface Props {
	placeholderText?: string;
	onChangeText?: (text: string) => void;
}

// react-native-web accepts "none", but React Native's TextStyle only lists visible outline styles.
const webNoOutline = {
	outlineStyle: "none",
	outlineWidth: 0,
} as unknown as TextStyle;

/** Shows a search field with a magnifying glass icon. */
export default function SearchBar({
	placeholderText = "",
	onChangeText,
}: Props) {
	const [focused, setFocused] = useState(false);

	// TODO: Fix the highlight to highlight the correct element
	return (
		<View
			style={[
				styles.input,
				{ flex: 1, justifyContent: "center" },
				focused && styles.inputFocus,
			]}
		>
			<View style={styles.inputIcon}>
				<Icon
					name={"magnifyingGlass"}
					size={24}
					color={colors.textExtraMuted}
				/>
			</View>
			<TextInput
				style={[styles.inputWithIcon, webNoOutline, { flex: 1, fontSize: 20 }]}
				onChangeText={onChangeText}
				placeholder={placeholderText}
				placeholderTextColor={colors.textExtraMuted}
				onFocus={() => setFocused(true)}
				onBlur={() => setFocused(false)}
			/>
		</View>
	);
}
