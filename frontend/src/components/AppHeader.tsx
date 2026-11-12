import { Text, View } from "react-native";
import type { Role } from "../types/organisation";

/** Profile menu items. */
export type ProfileMenuItem =
	| "profile"
	| "activity"
	| "preferences"
	| "help"
	| "logOut";

export type HeaderTab = "patient" | "journal" | "newNote";

type AppHeaderProps = {
	clinicName: string;
	firstName: string;
	lastName: string;
	role: Role;
	onHomePress: () => void;
	onSettingsPress: () => void;
	onMenuSelect: (item: ProfileMenuItem) => void;
	activeTab?: HeaderTab;
	onTabPress?: (tab: HeaderTab) => void;
	settingsActive?: boolean;
};

export default function AppHeader({
	clinicName,
	firstName,
	lastName,
	role,
	onHomePress,
	onSettingsPress,
	onMenuSelect,
	activeTab,
	onTabPress,
	settingsActive,
}: AppHeaderProps) {

  return (<View> <Text>Ready for placement</Text></View>);
}