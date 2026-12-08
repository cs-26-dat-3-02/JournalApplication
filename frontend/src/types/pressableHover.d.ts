/**
 * On web, react-native-web passes `hovered` to Pressable's `style` and
 * `children` callbacks, so a button can change look under the mouse:
 * `style={({ hovered }) => [styles.btn, hovered && styles.btnHover]}`.
 * React Native's own types only know `pressed`, because there is no hover on
 * a phone, so without this file that code fails to type-check.
 * `hovered` is always undefined on iOS and Android.
 */
import "react-native";

declare module "react-native" {
	interface PressableStateCallbackType {
		readonly hovered?: boolean;
	}
}
