// The overview image of a foot, the photo or the placeholder drawing, with the
// findings marked where they are. FootCloseUp crops the same image around one
// finding and stands in for a close-up when a registration has none. Used for
// a note's images and on a finding's development page.
import { StyleSheet, View } from "react-native";
import { colors, shadows } from "../../styles";
import { fileUrl } from "../api/http";
import { FOOT_ASPECT, footDrawing } from "../assets/feet";
import type { FileReference, View as FootView, Point } from "../types/common";
import type { Side } from "../types/foot";
import AuthImage from "./AuthImage";
import SymbolIcon from "./SymbolIcon";

export interface Marker {
	key: string;
	/** Fractions of the image, 0–1. */
	position: Point;
	/** `SymbolType.icon`. */
	icon: string;
	resolved: boolean;
}

interface Props {
	side: Side;
	view: FootView;
	photo?: FileReference | null;
	markers: Marker[];
	/** Width in pixels. The height follows `FOOT_ASPECT`. */
	width: number;
	markerSize?: number;
}

/**
 * @param side - The foot, to pick the drawing.
 * @param view - The side of the foot, to pick the drawing.
 * @param photo - The overview image's photo, if any.
 * @returns The photo if there is one, otherwise the drawing.
 */
function source(side: Side, view: FootView, photo?: FileReference | null) {
	return photo ? { uri: fileUrl(photo) } : footDrawing(side, view);
}

/** Overview photo (or drawing) of a foot with the findings marked on it. */
export default function FootImage({
	side,
	view,
	photo,
	markers,
	width,
	markerSize = 22,
}: Props) {
	const height = width / FOOT_ASPECT;
	return (
		<View style={[css.photo, { width, height }]}>
			<AuthImage
				source={source(side, view, photo)}
				style={{ width, height }}
				resizeMode="contain"
			/>
			{markers.map((m) => (
				<View
					key={m.key}
					style={[
						css.marker,
						{
							width: markerSize,
							height: markerSize,
							borderRadius: markerSize / 3.5,
							left: m.position.x * width - markerSize / 2,
							top: m.position.y * height - markerSize / 2,
						},
						m.resolved && css.markerResolved,
					]}
				>
					<SymbolIcon
						icon={m.icon}
						size={markerSize * 0.75}
						resolved={m.resolved}
					/>
				</View>
			))}
		</View>
	);
}

interface CloseUpProps {
	side: Side;
	view: FootView;
	photo?: FileReference | null;
	position: Point;
	size?: number;
	/** How many times the overview image is enlarged. */
	zoom?: number;
}

/** Square crop of the overview image centred on a finding. */
export function FootCloseUp({
	side,
	view,
	photo,
	position,
	size = 84,
	zoom = 3.5,
}: CloseUpProps) {
	const w = size * zoom;
	const h = w / FOOT_ASPECT;
	const left = Math.min(0, Math.max(size - w, size / 2 - position.x * w));
	const top = Math.min(0, Math.max(size - h, size / 2 - position.y * h));
	return (
		<View style={[css.closeUp, { width: size, height: size }]}>
			<AuthImage
				source={source(side, view, photo)}
				style={{ position: "absolute", width: w, height: h, left, top }}
				resizeMode="contain"
			/>
		</View>
	);
}

const css = StyleSheet.create({
	photo: {
		borderRadius: 14,
		overflow: "hidden",
		backgroundColor: "#f4efea",
	},
	marker: {
		position: "absolute",
		alignItems: "center",
		justifyContent: "center",
		backgroundColor: colors.surface,
		boxShadow: shadows.card,
	},
	markerResolved: {
		opacity: 0.7,
	},
	closeUp: {
		borderRadius: 12,
		overflow: "hidden",
		backgroundColor: "#f4efea",
	},
});
