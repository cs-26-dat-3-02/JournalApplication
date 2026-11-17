import "react-native";

declare module "react-native" {
	interface PressableStateCallbackType {
		readonly hovered?: boolean;
	}
}
