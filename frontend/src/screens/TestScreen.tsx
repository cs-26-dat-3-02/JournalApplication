import { Text, View } from "react-native";
import { type IconName, iconSvgs } from "../assets/icons";
import Icon from "../components/Icon";

/** Test screen that shows all icons in five sizes. */
export function TestScreen() {
	return (
		<View style={{ flex: 1, flexDirection: "column", padding: 10 }}>
			<AllIcons size={10} />
			<AllIcons size={20} />
			<AllIcons size={30} />
			<AllIcons size={40} />
			<AllIcons size={50} />
		</View>
	);
}

/** Shows all icons in one size, with their names. */
function AllIcons({ size }: { size?: number }) {
	const icons = Object.keys(iconSvgs) as IconName[];

	return (
		<View style={{ flex: 1, flexDirection: "row", padding: 10 }}>
			<Text>{`size: ${size}`}</Text>
			{icons.map((e) => (
				<View key={e} style={{ padding: 10 }}>
					<Text>{e}</Text>
					<Icon name={e} size={size} />
				</View>
			))}
		</View>
	);
}
