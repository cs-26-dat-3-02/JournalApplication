// Placeholder foot drawings shown when an overview image has no photo.
// Replace the PNG files in ./feet with MM's drawings, keeping the names.
import type { ImageSourcePropType } from "react-native";
import type { View } from "../types/common";
import type { Side } from "../types/foot";

const drawings: Record<Side, Record<View, ImageSourcePropType>> = {
	right: {
		top: require("./feet/hr-top.png"),
		sole: require("./feet/hr-sole.png"),
	},
	left: {
		top: require("./feet/hl-top.png"),
		sole: require("./feet/hl-sole.png"),
	},
};

/** Width / height of the foot drawings and overview photos. */
export const FOOT_ASPECT = 300 / 420;

/**
 * @param side - The foot.
 * @param view - The side of the foot.
 * @returns The placeholder drawing of `side` from `view`.
 */
export function footDrawing(side: Side, view: View): ImageSourcePropType {
	return drawings[side][view];
}
