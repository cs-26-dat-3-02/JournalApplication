import { House, Settings } from "lucide-react-native";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { Role } from "../types/organisation";
import Logo from "./Logo";
import { styles, shadows, radius, colors } from "../../styles"

/**Midlertilige props */
type AppHeaderProps = { 
	clinicName: string;
	firstName: string;
	lastName: string;
	role: Role;
};

const roleLabels: Record<Role, string> = {
	fcp: "Fodplejer",
	clinicAdmin: "Klinikadministrator",
	systemAdmin: "Systemadministrator",
};

export default function AppHeader({
	clinicName,
	firstName,
	lastName,
	role,
}: AppHeaderProps) {
	const initials = firstName[0] + lastName[0];
	const fullName = `${firstName} ${lastName}`;

	/**App header with styles from stylesheet */
	return (
		<View style={styles.appbar}>
			<View style={styles.brand}>
				<Logo />
				<View>
					<Text style={styles.brandTitle}>{clinicName}</Text>
					<Text style={styles.brandSub}>Fodpleje Journal</Text>
				</View>
			</View>
			<View style={styles.appbarRight}>
				<Pressable
					style={({ hovered }) => [
						styles.iconBtn,
						hovered && styles.iconBtnPressed,
					]}
					onPress={() => console.log("hjem")}
				>
					<House size={22} color="#292924" />
				</Pressable>
				<Pressable
					style={({ hovered }) => [
						styles.iconBtn,
						hovered && styles.iconBtnPressed,
					]}
					onPress={() => console.log("indstillinger")}
				>
					<Settings size={22} color="#292924" />
				</Pressable>
				<Pressable
					style={({ hovered }) => [
						styles.appbarRight,
						hovered && styles.iconBtnPressed,
					]}
					onPress={() => console.log("profil")}
				>
					<View style={styles.avatar}>
						<Text style={styles.avatarText}>{initials}</Text>
					</View>
					<View>
						<Text style={styles.menuProfileName}>{fullName}</Text>
						<Text style={styles.menuProfileRole}>{roleLabels[role]}</Text>
					</View>
				</Pressable>
			</View>
		</View>
	);
}
