import {
	Check,
	ChevronDown,
	ChevronRight,
	Eye,
	Globe,
	History,
	House,
	Layers,
	LogOut,
	Plus,
	Settings,
	User,
} from "lucide-react-native";
import { type ComponentRef, Fragment, useRef, useState } from "react";
import {
	Modal,
	Pressable,
	StyleSheet,
	useWindowDimensions,
	View,
} from "react-native";
import { palette, styles } from "../../styles";
import {
	type Language,
	setLanguage,
	type TextKey,
	t,
	useLanguage,
} from "../i18n";
import type { Role } from "../types/organisation";
import { fullName, initials } from "../utils/format";
import Logo from "./Logo";
import { Text } from "./Text";

export type HeaderTab = "patient" | "journal" | "newNote";

type AppHeaderProps = {
	clinicName: string;
	firstName: string;
	lastName: string;
	userRole: Role;
	onHomePress?: () => void;
	onSettingsPress: () => void;
	onMenuSelect: (item: ProfileMenuItem) => void;
	activeTab?: HeaderTab;
	onTabPress?: (tab: HeaderTab) => void;
	/** Tabs shown but not pressable, e.g. "newNote" for a patient without consent. */
	disabledTabs?: HeaderTab[];
	settingsActive?: boolean;
};

const roleLabels: Record<Role, TextKey> = {
	fcp: "header.role.fcp",
	clinicAdmin: "header.role.clinicAdmin",
	systemAdmin: "header.role.systemAdmin",
};

/** Menu tabs to pages that requires them */
const tabs = [
	{ key: "patient", label: "header.tab.patient", icon: User },
	{ key: "journal", label: "header.tab.journal", icon: Layers },
	{ key: "newNote", label: "header.tab.newNote", icon: Plus },
] as const;

/** Profile menu items. */
export type ProfileMenuItem =
	| "profile"
	| /**"activity"*/ "preferences"
	| "logOut";

/** Profile menu items above the divider with icons. */
const menuItems = [
	{ key: "profile", label: "header.menu.profile", icon: User },
	/**{ key: "activity", label: "header.menu.activity", icon: History },*/
	{ key: "preferences", label: "header.menu.preferences", icon: Eye },
] as const;

const languages: { code: Language; label: string }[] = [
	{ code: "da", label: "Dansk" },
	{ code: "en", label: "English" },
	{ code: "de", label: "Deutsch" },
];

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
	disabledTabs = [],
	settingsActive,
}: AppHeaderProps) {
	const name = fullName({ firstName, lastName });
	const userInitials = initials({ firstName, lastName });
	const [menuOpen, setMenuOpen] = useState(false);
	/** Where the menu opens, measured from the profile button so it fits any screen. */
	const [menuPosition, setMenuPosition] = useState({ top: 0, right: 0 });
	const profileRef = useRef<ComponentRef<typeof View>>(null);
	const { width } = useWindowDimensions();

	const language = useLanguage();
	const [languageOpen, setLanguageOpen] = useState(false);

	/** Measures the profile button on screen and opens the menu right below it. */
	function openMenu() {
		setLanguageOpen(false);
		profileRef.current?.measureInWindow((x, y, buttonWidth, buttonHeight) => {
			setMenuPosition({
				top: y + buttonHeight,
				right: width - (x + buttonWidth),
			});
			setMenuOpen(true);
		});
	}

	/**
	 * Closes the menu and reports the chosen item to the screen.
	 *
	 * @param item - The menu item that was pressed.
	 */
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
				accessibilityLabel={t("header.home")}
			>
				<Logo />
				<View>
					<Text style={styles.brandTitle}>{clinicName}</Text>
					<Text style={styles.brandSub}>
						{userRole === "systemAdmin"
							? t("system.subtitle")
							: "Fodpleje Journal"}
					</Text>
				</View>
			</Pressable>
			{activeTab && (
				<View
					style={[styles.seg, { alignSelf: "center" }]}
					accessibilityRole="tablist"
				>
					{tabs.map(({ key, label, icon: Icon }) => {
						const isActive = key === activeTab;
						const isDisabled = disabledTabs.includes(key);
						const color = isActive
							? palette.black
							: key === "newNote"
								? palette.orangeDeep
								: palette.ink;
						return (
							<Pressable
								style={({ hovered, pressed }) => [
									styles.segItem,
									!isDisabled && (hovered || pressed) && styles.segItemPressed,
									isActive && styles.segItemOn,
									isDisabled && styles.btnDisabled,
								]}
								key={key}
								disabled={isDisabled}
								accessibilityRole="tab"
								accessibilityState={{
									selected: isActive,
									disabled: isDisabled,
								}}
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
									{t(label)}
								</Text>
							</Pressable>
						);
					})}
				</View>
			)}
			<View style={styles.appbarRight}>
				{onHomePress && (
					<Pressable
						style={({ hovered }) => [
							styles.iconBtn,
							hovered && styles.iconBtnPressed,
						]}
						onPress={onHomePress}
						accessibilityRole="button"
						accessibilityLabel={t("header.home")}
					>
						<House size={22} color={palette.ink} />
					</Pressable>
				)}
				<Pressable
					style={({ hovered, pressed }) => [
						styles.iconBtn,
						(hovered || pressed) && styles.iconBtnPressed,
						settingsActive && styles.iconBtnCurrent,
					]}
					onPress={onSettingsPress}
					accessibilityRole="button"
					accessibilityLabel={t("app.settings.title")}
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
						accessibilityRole="button"
						accessibilityLabel={t("header.profileMenu", { name })}
						accessibilityState={{ expanded: menuOpen }}
					>
						<View style={styles.avatar}>
							<Text style={styles.avatarText}>{userInitials}</Text>
						</View>
						<View>
							<Text style={styles.menuProfileName}>{name}</Text>
							<Text style={styles.menuProfileRole}>
								{t(roleLabels[userRole])}
							</Text>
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
							accessibilityRole="button"
							accessibilityLabel={t("header.closeMenu")}
						/>
						<View style={[styles.menu, menuPosition]} accessibilityRole="menu">
							<View style={styles.menuHead}>
								<View style={styles.avatar}>
									<Text style={styles.avatarText}>{userInitials}</Text>
								</View>
								<View>
									<Text style={styles.menuHeadName}>{name}</Text>
									<Text style={styles.menuHeadSub}>
										{t(roleLabels[userRole])} · {clinicName}
									</Text>
								</View>
							</View>
							<View style={styles.divider} />
							{menuItems.map(({ key, label, icon: Icon }) => (
								<Fragment key={key}>
									<Pressable
										style={({ hovered, pressed }) => [
											styles.menuItem,
											(hovered || pressed) && styles.menuItemPressed,
										]}
										onPress={() => selectItem(key)}
										accessibilityRole="menuitem"
									>
										<Icon size={20} color={palette.ink} />
										<Text style={styles.menuItemText}>{t(label)}</Text>
									</Pressable>
									{key === "preferences" && (
										<>
											<Pressable
												style={({ hovered, pressed }) => [
													styles.menuItem,
													(hovered || pressed) && styles.menuItemPressed,
												]}
												onPress={() => setLanguageOpen(!languageOpen)}
												accessibilityRole="menuitem"
												accessibilityState={{ expanded: languageOpen }}
											>
												<Globe size={20} color={palette.ink} />
												<Text style={[styles.menuItemText, { flex: 1 }]}>
													{t("header.menu.language")}
												</Text>
												<Text style={[styles.small, styles.muted]}>
													{languages.find((l) => l.code === language)?.label}
												</Text>
												{languageOpen ? (
													<ChevronDown size={18} color={palette.ink} />
												) : (
													<ChevronRight size={18} color={palette.ink} />
												)}
											</Pressable>
											{languageOpen &&
												languages.map(({ code, label: name }) => (
													<Pressable
														key={code}
														style={({ hovered, pressed }) => [
															styles.menuItem,
															{ paddingLeft: 44 },
															(hovered || pressed) && styles.menuItemPressed,
														]}
														onPress={() => {
															setLanguage(code);
															setLanguageOpen(false);
														}}
														accessibilityRole="menuitem"
														accessibilityState={{ selected: code === language }}
													>
														<Text style={[styles.menuItemText, { flex: 1 }]}>
															{name}
														</Text>
														{code === language && (
															<Check size={18} color={palette.orangeDeep} />
														)}
													</Pressable>
												))}
										</>
									)}
								</Fragment>
							))}

							<View style={styles.divider} />

							<Pressable
								style={({ hovered, pressed }) => [
									styles.menuItem,
									(hovered || pressed) && styles.menuItemPressed,
								]}
								onPress={() => selectItem("logOut")}
								accessibilityRole="menuitem"
							>
								<LogOut size={20} color={palette.ink} />
								<Text style={styles.menuItemText}>
									{t("header.menu.logOut")}
								</Text>
							</Pressable>
						</View>
					</Modal>
				</View>
			</View>
		</View>
	);
}
