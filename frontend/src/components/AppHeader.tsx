import { House, Settings } from "lucide-react-native";
import { Pressable, StyleSheet, Text, View } from "react-native";
import type { Role } from "../types/organisation";
import Logo from "./Logo";
import { styles, shadows, radius, colors } from "../../styles"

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
						styles2.profile,
						hovered && styles.iconBtnPressed,
					]}
					onPress={() => console.log("profil")}
				>
					<View style={styles.avatar}>
						<Text style={styles.avatarText}>{initials}</Text>
					</View>
					<View>
						<Text style={styles.segText}>{fullName}</Text>
						<Text style={styles2.profileRole}>{roleLabels[role]}</Text>
					</View>
				</Pressable>
			</View>
		</View>
	);
}

const styles2 = StyleSheet.create({
	appbar: {
		height: 72,
		backgroundColor: "#ffffff",
		borderBottomWidth: 1,
		borderBottomColor: "rgba(84, 67, 58, 0.16)",
		flexDirection: "row",
		alignItems: "center",
		paddingHorizontal: 24,
		gap: 24,
	},
	brand: { flexDirection: "row", alignItems: "center", gap: 12 },
	clinicName: { fontSize: 16, fontWeight: "700", color: "#000000" },
	appName: { fontSize: 12, color: "#6b625c" },
	right: {
		flexDirection: "row",
		alignItems: "center",
		gap: 8,
		marginLeft: "auto",
	},

	iconBtn: {
		width: 48,
		height: 48,
		borderRadius: 24,
		alignItems: "center",
		justifyContent: "center",
	},

	profile: {
		flexDirection: "row",
		alignItems: "center",
		gap: 10,
		paddingVertical: 4,
		paddingLeft: 4,
		paddingRight: 12,
		borderRadius: 999,
	},
	avatar: {
		width: 40,
		height: 40,
		borderRadius: 20,
		backgroundColor: "#54433a",
		alignItems: "center",
		justifyContent: "center",
	},
	avatarText: { color: "#ffffff", fontWeight: "700", fontSize: 14 },
	profileName: { fontSize: 14, fontWeight: "600", color: "#292924" },
	profileRole: { fontSize: 12, color: "#6b625c" },
	iconBtnHover: { backgroundColor: "#f2f2f1" },
});
