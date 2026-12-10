import Svg, { Circle, Defs, Mask, Rect } from "react-native-svg";

/** Shows the app's logo. */
export default function Logo({ size = 40 }: { size?: number }) {
	return (
		<Svg width={size} height={size} viewBox="0 0 100 100">
			<Defs>
				<Mask id="logoMask">
					<Rect width="100" height="100" fill="#fff" />
					<Circle cx="73" cy="37" r="8.5" fill="#000" />
					<Rect x="65" y="51" width="16" height="60" rx="8" fill="#000" />
				</Mask>
			</Defs>
			<Circle cx="50" cy="50" r="50" fill="#e96e00" mask="url(#logoMask)" />
		</Svg>
	);
}
