import { useState } from "react";
import { Pressable } from "react-native";
import { colors, styles } from "../../styles";
import type { IconName } from "../assets/icons";
import Icon from "./Icon";
import { Text } from "./Text";

interface Props {
	text: string;
	iconName: IconName;
	onPress?: () => void;
}

/** Shows a big orange button with an icon and text. */
export function OrangePillButton({ text, iconName, onPress }: Props) {
	const [hovering, onHover] = useState(false);

	return (
		<Pressable
			style={[
				styles.btn,
				{ backgroundColor: colors.accent },
				{ height: 55 },
				hovering && styles.btnPrimaryPressed,
			]}
			onHoverIn={() => onHover(true)}
			onHoverOut={() => onHover(false)}
			onPress={onPress}
			accessibilityRole="button"
		>
			<Icon name={iconName} color={colors.textInverse} size={24} />
			<Text style={[styles.h3, { color: colors.textInverse }]}>{text}</Text>
		</Pressable>
	);
}
