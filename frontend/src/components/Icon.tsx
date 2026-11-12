// The UI icons, e.g. edit, check and alert, drawn from the SVGs in
// assets/icons.ts in any colour. Used in buttons, notices and links throughout
// the app. Finding symbols use SymbolIcon instead.
import { SvgXml } from "react-native-svg";
import { colors } from "../../styles";
import { type IconName, iconSvgs } from "../assets/icons";

interface Props {
	name: IconName;
	size?: number;
	color?: string;
}

/** One of the UI icons in `assets/icons.ts`, drawn in `color`. */
export default function Icon({ name, size = 20, color = colors.text }: Props) {
	return (
		<SvgXml xml={iconSvgs[name]} width={size} height={size} color={color} />
	);
}
