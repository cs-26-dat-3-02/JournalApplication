import {
	ChevronDown,
	Eye,
	History,
	House,
	Layers,
	LogOut,
	Plus,
	Settings,
	User,
	Video,
} from "lucide-react-native";
import { useRef, useState } from "react";
import {
	Modal,
	Pressable,
	StyleSheet,
	Text,
	useWindowDimensions,
	View,
} from "react-native";
import { palette, styles } from "../../styles";
import type { Role } from "../types/organisation";
import { fullName, initials } from "../utils/format";
import Logo from "./Logo";

export type HeaderTab = "patient" | "journal" | "newNote";

type AppHeaderProps = {
	clinicName: string;
	firstName: string;
	lastName: string;
	userRole: Role;
	onHomePress: () => void;
	onSettingsPress: () => void;
	onMenuSelect: (item: ProfileMenuItem) => void;
	activeTab?: HeaderTab;
	onTabPress?: (tab: HeaderTab) => void;
	settingsActive?: boolean;
};

/** Temporary danish text */
const roleLabels: Record<Role, string> = {
	fcp: "Fodplejer",
	clinicAdmin: "Klinikadministrator",
	systemAdmin: "Systemadministrator",
};

/** Menu tabs to pages that requires them */
const tabs = [
	{ key: "patient", label: "Patient", icon: User },
	{ key: "journal", label: "Samlet journal", icon: Layers },
	{ key: "newNote", label: "Ny notering", icon: Plus },
] as const;

/** Profile menu items. */
export type ProfileMenuItem =
	| "profile"
	| "activity"
	| "preferences"
	| "help"
	| "logOut";

/** Profile menu items above the divider with icons. */
const menuItems = [
	{ key: "profile", label: "Min profil", icon: User },
	{ key: "activity", label: "Min aktivitet", icon: History },
	{ key: "preferences", label: "Præferencer", icon: Eye },
	{ key: "help", label: "Hjælp og introvideo", icon: Video },
] as const;

/**
 Example on how to use the header on pages
 * @example
 * <AppHeader
 * 	clinicName="Fodklinikken" firstName="Bruger" lastName="Brugersen" userRole="clinicAdmin"
 * 	onHomePress={...} onSettingsPress={...} onMenuSelect={(item) => ...}
 * 	activeTab="patient" onTabPress={(tab) => ...}
 * />
 */
export default function AppHeader({
	clinicName,
	firstName,
	lastName,
	userRole,
	onHomePress,
	onSettingsPress,
	onMenuSelect,
	activeTab,
	onTabPress,
	settingsActive,
}: AppHeaderProps) {
	const name = fullName({ firstName, lastName });
	const userInitials = initials({ firstName, lastName });
	const [menuOpen, setMenuOpen] = useState(false);
	/** Where the menu opens, measured from the profile button so it fits any screen. */
	const [menuPosition, setMenuPosition] = useState({ top: 0, right: 0 });
	const profileRef = useRef<View>(null);
	const { width } = useWindowDimensions();

	/** Measures the profile button on screen and opens the menu right below it. */
	function openMenu() {
		profileRef.current?.measureInWindow((x, y, buttonWidth, buttonHeight) => {
			setMenuPosition({
				top: y + buttonHeight,
				right: width - (x + buttonWidth),
			});
			setMenuOpen(true);
		});
	}

	/** Closes the menu and reports the chosen item to the screen. */
	function selectItem(item: ProfileMenuItem) {
		setMenuOpen(false);
		onMenuSelect(item);
	}

	return (
		<View style={[styles.appbar, { zIndex: 10 }]}>
			<Pressable
				style={styles.brand}
				onPress={onHomePress}
				accessibilityRole="link"
				accessibilityLabel="Til forsiden"
			>
				<Logo />
				<View>
					<Text style={styles.brandTitle}>{clinicName}</Text>
					<Text style={styles.brandSub}>Fodpleje Journal</Text>
				</View>
			</Pressable>
			{activeTab && (
				<View style={[styles.seg, { alignSelf: "center" }]}>
					{tabs.map(({ key, label, icon: Icon }) => {
						const isActive = key === activeTab;
						const color = isActive
							? palette.black
							: key === "newNote"
								? palette.orangeDeep
								: palette.ink;
						return (
							<Pressable
								style={({ hovered, pressed }) => [
									styles.segItem,
									(hovered || pressed) && styles.segItemPressed,
									isActive && styles.segItemOn,
								]}
								key={key}
								onPress={() => onTabPress?.(key)}
							>
								<Icon size={18} color={color} />
								<Text
									style={[
										styles.segText,
										isActive && styles.segTextOn,
										{ color },
									]}
								>
									{label}
								</Text>
							</Pressable>
						);
					})}
				</View>
			)}
			<View style={styles.appbarRight}>
				<Pressable
					style={({ hovered }) => [
						styles.iconBtn,
						hovered && styles.iconBtnPressed,
					]}
					onPress={onHomePress}
				>
					<House size={22} color={palette.ink} />
				</Pressable>
				<Pressable
					style={({ hovered, pressed }) => [
						styles.iconBtn,
						(hovered || pressed) && styles.iconBtnPressed,
						settingsActive && styles.iconBtnCurrent,
					]}
					onPress={onSettingsPress}
				>
					<Settings
						size={22}
						color={settingsActive ? palette.orangeDeep : palette.ink}
					/>
				</Pressable>
				<View>
					<Pressable
						ref={profileRef}
						style={({ hovered }) => [
							styles.profileBtn,
							(hovered || menuOpen) && styles.iconBtnPressed,
						]}
						onPress={openMenu}
					>
						<View style={styles.avatar}>
							<Text style={styles.avatarText}>{userInitials}</Text>
						</View>
						<View>
							<Text style={styles.menuProfileName}>{name}</Text>
							<Text style={styles.menuProfileRole}>{roleLabels[userRole]}</Text>
						</View>
						<ChevronDown size={16} color={palette.ink} />
					</Pressable>

					<Modal
						visible={menuOpen}
						transparent
						onRequestClose={() => setMenuOpen(false)}
					>
						{/* Invisible layer over the whole screen so when you press outside the menu closes */}
						<Pressable
							style={StyleSheet.absoluteFill}
							onPress={() => setMenuOpen(false)}
						/>
						<View style={[styles.menu, menuPosition]}>
							<View style={styles.menuHead}>
								<View style={styles.avatar}>
									<Text style={styles.avatarText}>{userInitials}</Text>
								</View>
								<View>
									<Text style={styles.menuHeadName}>{name}</Text>
									<Text style={styles.menuHeadSub}>
										{roleLabels[userRole]} · {clinicName}
									</Text>
								</View>
							</View>
							<View style={styles.divider} />
							{menuItems.map(({ key, label, icon: Icon }) => (
								<Pressable
									key={key}
									style={({ hovered, pressed }) => [
										styles.menuItem,
										(hovered || pressed) && styles.menuItemPressed,
									]}
									onPress={() => selectItem(key)}
								>
									<Icon size={20} color={palette.ink} />
									<Text style={styles.menuItemText}>{label}</Text>
								</Pressable>
							))}

							<View style={styles.divider} />

							<Pressable
								style={({ hovered, pressed }) => [
									styles.menuItem,
									(hovered || pressed) && styles.menuItemPressed,
								]}
								onPress={() => selectItem("logOut")}
							>
								<LogOut size={20} color={palette.ink} />
								<Text style={styles.menuItemText}>Log ud</Text>
							</Pressable>
						</View>
					</Modal>
				</View>
			</View>
		</View>
	);
}
