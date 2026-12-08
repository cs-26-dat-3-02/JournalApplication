import {colors, styles} from "../../styles";
import {TextInput, View} from "react-native";
import Icon from "./Icon";
import {useState} from "react";

interface Props {
	placeholderText?: string;
	onChangeText?: (text: string) => void;
}

export default function SearchBar({placeholderText = "", onChangeText}: Props) {
	const [focused, setFocused] = useState(false);

	{/*TODO: Fix the highlight to highlight the correct element*/}
	return (
		<View style={[styles.input, { flex: 1, justifyContent: "center" }, focused && styles.inputFocus]}>
			<View style={styles.inputIcon}>
				<Icon name={"magnifying_glass"} size={24} color={colors.textExtraMuted} />
			</View>
			<TextInput
				style={[styles.inputWithIcon, { outlineStyle: "none", outlineWidth: 0 } as any, { flex: 1, fontSize: 20 }]}
				onChangeText={onChangeText}
				placeholder={placeholderText}
				placeholderTextColor={colors.textExtraMuted}
				onFocus={() => setFocused(true)}
				onBlur={() => setFocused(false)}
			/>
		</View>
	);
}

