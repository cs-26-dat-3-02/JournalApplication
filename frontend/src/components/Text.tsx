import { Inter_400Regular } from "@expo-google-fonts/inter/400Regular";
import { Inter_500Medium } from "@expo-google-fonts/inter/500Medium";
import { Inter_600SemiBold } from "@expo-google-fonts/inter/600SemiBold";
import { Inter_700Bold } from "@expo-google-fonts/inter/700Bold";
import { Inter_800ExtraBold } from "@expo-google-fonts/inter/800ExtraBold";
import { type ComponentPropsWithRef, createContext, useContext } from "react";
import {
	Text as NativeText,
	TextInput as NativeTextInput,
	type StyleProp,
	StyleSheet,
	type TextStyle,
} from "react-native";
import { markActivity } from "../auth/idleLock";
import { useTextScale } from "../utils/textSize";

/** The Inter file for each weight the app uses, under the font name the text gets. */
export const fonts = {
	inter400: Inter_400Regular,
	inter500: Inter_500Medium,
	inter600: Inter_600SemiBold,
	inter700: Inter_700Bold,
	inter800: Inter_800ExtraBold,
};

type Weight = 400 | 500 | 600 | 700 | 800;

const named: Record<string, Weight> = {
	thin: 400,
	ultralight: 400,
	light: 400,
	normal: 400,
	regular: 400,
	medium: 500,
	semibold: 600,
	bold: 700,
	condensedBold: 700,
	heavy: 800,
	black: 800,
};

/** The size React Native draws text with when the style has none. */
const defaultSize = 14;

// The weight of the text around a nested text, so a nested text without its own weight keeps it.
// It is `null` outside a text.
const Surrounding = createContext<Weight | null>(null);

/**
 * Turns a `fontWeight` into the nearest weight the app has a font file for.
 *
 * @param weight - The weight from the style, or `undefined` if the style has none.
 * @param fallback - The weight to use when the style has none.
 * @returns The weight to draw the text with.
 */
function toWeight(weight: TextStyle["fontWeight"], fallback: Weight): Weight {
	if (weight === undefined) return fallback;
	const n = typeof weight === "number" ? weight : Number(weight);
	if (Number.isNaN(n)) return named[weight] ?? fallback;
	const rounded = Math.round(n / 100) * 100;
	return Math.min(800, Math.max(400, rounded)) as Weight;
}

/**
 * Adds the Inter font that matches the weight in the style. Android draws the device's own font
 * too narrow on some tablets, which cut off the last letters, so all text uses Inter instead.
 * A style that picks its own `fontFamily` keeps it. The text is also enlarged to the size the
 * user has chosen.
 *
 * @param style - The style of the text.
 * @param surrounding - The weight of the text around it, or `null` if it is not nested.
 * @param scale - How much to enlarge the text, from `useTextScale`.
 * @returns The style with the font added, and the weight it ended up with.
 */
function withFont(
	style: StyleProp<TextStyle>,
	surrounding: Weight | null,
	scale: number,
): { style: StyleProp<TextStyle>; weight: Weight } {
	const flat = StyleSheet.flatten(style);
	const fallback = surrounding ?? 400;
	// A nested text without its own size already gets the enlarged size around it.
	const fontSize =
		flat?.fontSize ?? (surrounding === null ? defaultSize : undefined);
	const size: TextStyle = {
		...(fontSize && { fontSize: fontSize * scale }),
		...(flat?.lineHeight && { lineHeight: flat.lineHeight * scale }),
	};
	if (flat?.fontFamily) return { style: [style, size], weight: fallback };
	const weight = toWeight(flat?.fontWeight, fallback);
	return {
		style: [
			style,
			size,
			{ fontFamily: `inter${weight}`, fontWeight: "normal" },
		],
		weight,
	};
}

/**
 * Text in the app's font. Use it instead of `Text` from React Native. A nested text without its
 * own `fontWeight` keeps the weight of the text around it.
 *
 * @param props - The same props as React Native's `Text`.
 */
export function Text(props: ComponentPropsWithRef<typeof NativeText>) {
	const surrounding = useContext(Surrounding);
	const { style, weight } = withFont(props.style, surrounding, useTextScale());
	return (
		<Surrounding.Provider value={weight}>
			<NativeText {...props} style={style} />
		</Surrounding.Provider>
	);
}

/**
 * A text field in the app's font. Use it instead of `TextInput` from React Native.
 *
 * @param props - The same props as React Native's `TextInput`.
 */
export function TextInput(
	props: ComponentPropsWithRef<typeof NativeTextInput>,
) {
	const { style } = withFont(props.style, null, useTextScale());
	return (
		<NativeTextInput
			{...props}
			style={style}
			onChangeText={(text) => {
				markActivity();
				props.onChangeText?.(text);
			}}
		/>
	);
}
