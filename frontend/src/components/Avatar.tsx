import { Text, View } from "react-native";
import { colors } from "../../styles";

// TODO: Add fonts to stylesheet

/** Shows a round avatar with the person's initials. */
export function Avatar({
	firstname,
	lastname,
	light,
	size = 70,
}: {
	firstname: string;
	lastname: string;
	light?: boolean;
	size?: number;
}) {
	return (
		<View
			style={{
				width: size,
				height: size,
				borderRadius: size / 2,
				backgroundColor: light ? colors.surfaceSoft : colors.textWarning,
				alignItems: "center",
				justifyContent: "center",
			}}
		>
			<Text
				style={{
					color: light ? colors.textWarning : colors.textInverse,
					fontSize: size * 0.35,
				}}
			>
				{`${firstname.at(0)}.${lastname.at(0)}`}
			</Text>
		</View>
	);
}
