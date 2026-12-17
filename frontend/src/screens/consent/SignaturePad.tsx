// Interactive signature pad that captures finger/mouse strokes as lists of
// (x, y) points, renders them live with react-native-svg, and exports the
// finished drawing as an ImageFile (2× PNG on web, SVG on native) for upload.
import { useMemo, useRef } from "react";
import {
	type GestureResponderEvent,
	type LayoutChangeEvent,
	PanResponder,
	Platform,
	StyleSheet,
	View,
	type ViewStyle,
} from "react-native";
import Svg, { Path } from "react-native-svg";
import { colors } from "../../../styles";
import { Text } from "../../components/Text";
import type { ImageFile, Point } from "../../types/common";

/** One continuous finger/mouse drag from press down to release. */
export type Stroke = Point[];

/** Measured size of the pad in logical pixels, used when exporting the image. */
export interface PadSize {
	width: number;
	height: number;
}

const DEFAULT_PAD_SIZE: PadSize = { width: 640, height: 220 };
const STROKE_WIDTH = 3;

/**
 * Rounds to one decimal, so the SVG path text stays short.
 *
 * @param n - The number.
 * @returns The rounded number as text.
 */
function round(n: number): string {
	return (Math.round(n * 10) / 10).toString();
}

/**
 * Keeps a value between `min` and `max`, so a drag past the edge stays on the pad.
 *
 * @param value - The value.
 * @param min - The lowest allowed value.
 * @param max - The highest allowed value.
 * @returns The value, moved inside the limits if needed.
 */
function clamp(value: number, min: number, max: number): number {
	return Math.max(min, Math.min(max, value));
}

/**
 * Converts a stroke's sampled points into an SVG path string (`d` attribute).
 *
 * SVG path commands used here:
 * - `M x y`            Move pen to `(x, y)` without drawing.
 * - `L x y`            Draw a straight line to `(x, y)`.
 * - `Q cx cy x y`      Draw a quadratic Bézier curve from the current pen position
 *                      to `(x, y)`, pulled smoothly toward control point `(cx, cy)`.
 *
 * Why midpoints? If we connected sampled points with `L`, fast finger drags would
 * look jagged. Instead, each recorded point `curr` acts as the curve's control
 * point and the curve ends halfway to `next` (`midX`, `midY`), so consecutive
 * curve segments join tangentially without sharp corners.
 *
 * @param points - The points of one stroke.
 * @returns The SVG path text, or `""` for a stroke with no points.
 */
export function strokeToSvgPath(points: Stroke): string {
	if (points.length === 0) return "";
	const first = points[0];
	// Single tap (1 point): SVG won't paint a zero-length move, so draw a 0.1px
	// line; combined with strokeLinecap="round" it renders as a clean dot.
	if (points.length === 1) {
		return `M ${round(first.x)} ${round(first.y)} L ${round(first.x + 0.1)} ${round(first.y + 0.1)}`;
	}
	// Two points: not enough points to bend a curve, so draw one straight segment.
	if (points.length === 2) {
		const second = points[1];
		return `M ${round(first.x)} ${round(first.y)} L ${round(second.x)} ${round(second.y)}`;
	}

	// Start the pen at the first touched point.
	let d = `M ${round(first.x)} ${round(first.y)}`;
	for (let i = 1; i < points.length - 1; i++) {
		const curr = points[i];
		const next = points[i + 1];
		// Midpoint between curr and next becomes the end of this curve segment
		// (and automatically the start of the next iteration's curve segment).
		const midX = (curr.x + next.x) / 2;
		const midY = (curr.y + next.y) / 2;
		// Bend the curve toward `curr` and land smoothly on `(midX, midY)`.
		d += ` Q ${round(curr.x)} ${round(curr.y)} ${round(midX)} ${round(midY)}`;
	}
	// Finish the stroke by connecting the last midpoint to the final point.
	const last = points[points.length - 1];
	d += ` L ${round(last.x)} ${round(last.y)}`;
	return d;
}

/**
 * Puts all the strokes in one SVG file with a white background and black lines.
 *
 * @param strokes - The drawn strokes.
 * @param size - The size of the pad.
 * @returns The SVG as text.
 */
export function buildSignatureSvg(strokes: Stroke[], size: PadSize): string {
	// Guard against 0px dimensions if exported before layout finishes.
	const width = Math.max(1, Math.round(size.width));
	const height = Math.max(1, Math.round(size.height));
	const paths = strokes
		.map(strokeToSvgPath)
		.filter((d) => d.length > 0)
		.map(
			(d) =>
				// fill="none" prevents SVG from filling the area inside loops;
				// round linecap/linejoin gives soft ink ends and corners.
				`<path d="${d}" fill="none" stroke="#000000" stroke-width="${STROKE_WIDTH}" stroke-linecap="round" stroke-linejoin="round"/>`,
		)
		.join("");

	// viewBox defines the coordinate system matching the pad's pixel coordinates,
	// and <rect> paints a solid white background instead of transparent.
	return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><rect width="100%" height="100%" fill="#ffffff"/>${paths}</svg>`;
}

/**
 * Exports the drawn strokes as an `ImageFile` ready to upload via `registerConsent`.
 *
 * - On **web**, redraws the same quadratic curves onto an off-screen 2× HTML
 *   `<canvas>` and encodes a crisp PNG (`data:image/png;base64,...`).
 * - On **iOS/Android**, builds a standalone SVG data URI (no DOM canvas exists
 *   on native, and the backend accepts both PNG and SVG).
 *
 * @param strokes - The drawn strokes.
 * @param size - The size of the pad.
 * @param fileBaseName - The file name without extension.
 * @returns The image, ready to upload.
 */
export function exportSignatureImage(
	strokes: Stroke[],
	size: PadSize,
	fileBaseName: string,
): ImageFile {
	const width = Math.max(1, Math.round(size.width));
	const height = Math.max(1, Math.round(size.height));

	if (Platform.OS === "web" && typeof document !== "undefined") {
		// Double the pixel buffer for crisp Retina output, then scale the drawing
		// context by 2× so we can still draw using the original (x, y) coordinates.
		const scale = 2;
		const canvas = document.createElement("canvas");
		canvas.width = width * scale;
		canvas.height = height * scale;
		const ctx = canvas.getContext("2d");
		if (ctx) {
			ctx.scale(scale, scale);
			ctx.fillStyle = "#ffffff";
			ctx.fillRect(0, 0, width, height);
			ctx.strokeStyle = "#000000";
			ctx.lineWidth = STROKE_WIDTH;
			ctx.lineCap = "round";
			ctx.lineJoin = "round";

			// Mirror the exact same M / L / Q smoothing logic from `strokeToSvgPath`.
			for (const points of strokes) {
				if (points.length === 0) continue;
				ctx.beginPath();
				ctx.moveTo(points[0].x, points[0].y);
				if (points.length === 1) {
					ctx.lineTo(points[0].x + 0.1, points[0].y + 0.1);
				} else if (points.length === 2) {
					ctx.lineTo(points[1].x, points[1].y);
				} else {
					for (let i = 1; i < points.length - 1; i++) {
						const midX = (points[i].x + points[i + 1].x) / 2;
						const midY = (points[i].y + points[i + 1].y) / 2;
						ctx.quadraticCurveTo(points[i].x, points[i].y, midX, midY);
					}
					const last = points[points.length - 1];
					ctx.lineTo(last.x, last.y);
				}
				ctx.stroke();
			}

			// Encode the canvas bitmap as a base64 PNG data URI (turned into a Blob in http.ts).
			return {
				uri: canvas.toDataURL("image/png"),
				name: `${fileBaseName}.png`,
				type: "image/png",
			};
		}
	}

	// Native fallback (iOS/Android): URL-encode the SVG XML into a data URI.
	const svg = buildSignatureSvg(strokes, { width, height });
	return {
		uri: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`,
		name: `${fileBaseName}.svg`,
		type: "image/svg+xml",
	};
}

interface SignaturePadProps {
	/** Controlled list of strokes owned by the parent screen (so "Skriv igen" can clear them). */
	strokes: Stroke[];
	/** Functional state updater passed straight to the parent's `setStrokes`. */
	onChangeStrokes: (updater: (prev: Stroke[]) => Stroke[]) => void;
	/** Reports the pad's laid-out dimensions so the exported image matches the pad aspect ratio. */
	onSizeChange?: (size: PadSize) => void;
	/** Fires `true` while a finger is down so the parent `ScrollView` can pause scrolling. */
	onDrawingChange?: (drawing: boolean) => void;
	hint: string;
	accessibilityLabel: string;
	hintFontSize?: number;
	disabled?: boolean;
}

// Web-only CSS properties that prevent mobile/desktop browsers from scrolling
// the page or selecting text while the user drags across the signature box.
// Cast through `unknown` because React Native's `ViewStyle` type does not list
// web-only CSS properties even though `react-native-web` forwards them to the DOM.
const webPadStyle: ViewStyle =
	Platform.OS === "web"
		? ({
				touchAction: "none",
				userSelect: "none",
				cursor: "crosshair",
			} as unknown as ViewStyle)
		: {};

/**
 * Interactive finger/mouse signature pad styled to match `frontend_demo/samtykke.html`.
 */
export default function SignaturePad({
	strokes,
	onChangeStrokes,
	onSizeChange,
	onDrawingChange,
	hint,
	accessibilityLabel,
	hintFontSize = 17,
	disabled = false,
}: SignaturePadProps) {
	// PanResponder is created once in `useMemo([])` so mid-stroke re-renders never
	// interrupt an active gesture. Keeping the latest size/props in refs ensures
	// the long-lived gesture handlers always read current values without stale closures.
	const sizeRef = useRef<PadSize>(DEFAULT_PAD_SIZE);
	const disabledRef = useRef(disabled);
	disabledRef.current = disabled;

	const onChangeRef = useRef(onChangeStrokes);
	onChangeRef.current = onChangeStrokes;

	const onDrawingRef = useRef(onDrawingChange);
	onDrawingRef.current = onDrawingChange;

	const panResponder = useMemo(() => {
		/**
		 * Gets the touch point on the pad, kept inside the pad.
		 *
		 * @param evt - The touch event.
		 * @returns The point.
		 */
		const pointFromEvent = (evt: GestureResponderEvent): Point => {
			// locationX/locationY are already relative to the pad View's top-left corner.
			const { locationX, locationY } = evt.nativeEvent;
			const { width, height } = sizeRef.current;
			return {
				x: clamp(locationX, 0, width),
				y: clamp(locationY, 0, height),
			};
		};

		return PanResponder.create({
			// Claim both press-down and drag gestures unless the pad is disabled.
			onStartShouldSetPanResponder: () => !disabledRef.current,
			onMoveShouldSetPanResponder: () => !disabledRef.current,
			// Refuse to hand the gesture over to parent views (like ScrollView) mid-stroke.
			onPanResponderTerminationRequest: () => false,
			onPanResponderGrant: (evt) => {
				if (disabledRef.current) return;
				onDrawingRef.current?.(true);
				const pt = pointFromEvent(evt);
				// Start a new stroke array containing the initial touchdown point.
				onChangeRef.current((prev) => [...prev, [pt]]);
			},
			onPanResponderMove: (evt) => {
				if (disabledRef.current) return;
				const pt = pointFromEvent(evt);
				onChangeRef.current((prev) => {
					if (prev.length === 0) return [[pt]];
					const current = prev[prev.length - 1];
					const last = current[current.length - 1];
					// Skip points closer than ~1.4px (dx² + dy² < 2) to reduce jitter and
					// avoid storing redundant points; comparing squared distance avoids Math.sqrt.
					const dx = pt.x - last.x;
					const dy = pt.y - last.y;
					if (dx * dx + dy * dy < 2) return prev;
					// Build a new array (instead of mutating `prev`) so React detects the
					// state change and re-renders the updated active stroke.
					const next = prev.slice(0, -1);
					next.push([...current, pt]);
					return next;
				});
			},
			onPanResponderRelease: () => {
				onDrawingRef.current?.(false);
			},
			onPanResponderTerminate: () => {
				onDrawingRef.current?.(false);
			},
		});
	}, []);

	/**
	 * Saves the pad's size when it mounts or resizes, so drawing and export use the real size.
	 *
	 * @param evt - The layout event.
	 */
	const handleLayout = (evt: LayoutChangeEvent) => {
		const { width, height } = evt.nativeEvent.layout;
		if (width > 0 && height > 0) {
			sizeRef.current = { width, height };
			onSizeChange?.({ width, height });
		}
	};

	return (
		<View
			testID="signature-pad"
			accessibilityLabel={accessibilityLabel}
			onLayout={handleLayout}
			style={[local.pad, webPadStyle, disabled && local.padDisabled]}
			// Spreads React Native's gesture event props (onResponderGrant/Move/Release...).
			{...panResponder.panHandlers}
		>
			{/* Every decorative child has pointerEvents="none" so touch/mouse coordinates
			    are always measured relative to the outer pad View, never a child Text/Svg. */}
			<Text pointerEvents="none" style={local.xMark}>
				×
			</Text>
			<View pointerEvents="none" style={local.baseline} />
			{/* Full-bleed SVG overlay covering the entire pad where all strokes are drawn live.
			    Explicit 100% width/height is required because react-native-svg skips the 100%
			    default when position is "absolute" (otherwise web <svg> clips at 300×150px). */}
			<Svg
				pointerEvents="none"
				width="100%"
				height="100%"
				style={StyleSheet.absoluteFill}
			>
				{strokes.map((stroke, idx) => (
					<Path
						// biome-ignore lint/suspicious/noArrayIndexKey: strokes are append-only until cleared
						key={idx}
						d={strokeToSvgPath(stroke)}
						fill="none"
						stroke={colors.textStrong}
						strokeWidth={STROKE_WIDTH}
						strokeLinecap="round"
						strokeLinejoin="round"
					/>
				))}
			</Svg>
			<Text
				pointerEvents="none"
				style={[local.hint, { fontSize: hintFontSize }]}
			>
				{hint}
			</Text>
		</View>
	);
}

const local = StyleSheet.create({
	pad: {
		position: "relative",
		height: 220,
		marginTop: 12,
		borderRadius: 20,
		borderWidth: 2,
		borderStyle: "dashed",
		borderColor: colors.borderStrong,
		backgroundColor: colors.background,
		overflow: "hidden",
	},
	padDisabled: {
		opacity: 0.65,
	},
	xMark: {
		position: "absolute",
		left: 32,
		bottom: 62,
		fontSize: 28,
		lineHeight: 32,
		fontWeight: "700",
		color: colors.borderPressed,
	},
	baseline: {
		position: "absolute",
		left: 32,
		right: 32,
		bottom: 56,
		borderTopWidth: 2,
		borderColor: colors.borderPressed,
	},
	hint: {
		position: "absolute",
		left: 16,
		right: 16,
		bottom: 18,
		textAlign: "center",
		color: colors.textMuted,
	},
});
