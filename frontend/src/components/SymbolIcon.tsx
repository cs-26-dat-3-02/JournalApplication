// The symbol of a kind of finding, e.g. Nedgroet negl, in the accent colour,
// or grey when the finding is resolved. Used in a note's list of findings, as
// the markers on FootImage, and in the heading of a finding's development page.
import { SvgXml } from "react-native-svg";
import { colors } from "../../styles";
import { fallbackSymbolSvg, symbolSvgs } from "../assets/symbols";

interface Props {
	/** `SymbolType.icon`, e.g. `symbols/revne.svg`. The file name picks the placeholder. */
	icon: string;
	size?: number;
	/** Resolved findings are drawn grey. */
	resolved?: boolean;
}

/**
 * The symbol of a symbol type, in the accent colour, or grey when resolved. An
 * icon without a placeholder gets a dashed square.
 */
export default function SymbolIcon({
	icon,
	size = 32,
	resolved = false,
}: Props) {
	const key = icon.replace(/^.*\//, "").replace(/\.svg$/, "");
	return (
		<SvgXml
			xml={symbolSvgs[key] ?? fallbackSymbolSvg}
			width={size}
			height={size}
			color={resolved ? colors.textPlaceholder : colors.accent}
		/>
	);
}
