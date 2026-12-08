import { colors, styles } from "../../styles";
import {Pressable, Text, View} from "react-native";
import Icon from "./Icon";
import {IconName} from "../assets/icons";
import {useState} from "react";



interface Props {
	text: string;
	iconName: IconName;
	onPress?: () => void;
}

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
		>
			<Icon name={iconName} color={colors.textInverse} size={24} />
			<Text style={[styles.h3, { color: colors.textInverse }]}>
				{text}
			</Text>
		</Pressable>
	);
}
