// A dropdown: a field that shows the chosen option and opens a menu of the
// options when pressed, like a native select. The field looks like the other
// form inputs and the menu like the profile menu, both from styles.ts. The
// menu opens in a Modal placed under the field, so a parent's overflow or
// zIndex cannot hide it, and pressing outside closes it.
import { type ComponentRef, useRef, useState } from "react";
import {
	Modal,
	Pressable,
	ScrollView,
	useWindowDimensions,
	View,
} from "react-native";
import { colors, styles } from "../../styles";
import Icon from "./Icon";
import { Text } from "./Text";

/** One line in the menu: the value given to `onChange` and the text shown. */
export interface DropdownOption<T extends string> {
	value: T;
	label: string;
}

interface Props<T extends string> {
	options: readonly DropdownOption<T>[];
	/** The chosen value, or `null` to show `placeholder`. */
	value: T | null;
	onChange: (value: T) => void;
	placeholder?: string;
	/** Read by screen readers, e.g. the field's label. */
	accessibilityLabel?: string;
}

/** Where the field is on the screen, from `measureInWindow`. */
interface Anchor {
	x: number;
	y: number;
	width: number;
	height: number;
}

/** Gap between the field and the menu. */
const gap = 6;

/** Field that opens a menu of `options`, of which one can be chosen. */
export default function Dropdown<T extends string>({
	options,
	value,
	onChange,
	placeholder = "",
	accessibilityLabel,
}: Props<T>) {
	const field = useRef<ComponentRef<typeof View>>(null);
	const [anchor, setAnchor] = useState<Anchor | null>(null);
	const window = useWindowDimensions();
	const selected = options.find((o) => o.value === value);

	/** Finds where the field is on the screen and opens the menu there. */
	const open = () =>
		field.current?.measureInWindow((x, y, width, height) =>
			setAnchor({ x, y, width, height }),
		);
	/** Closes the menu. */
	const close = () => setAnchor(null);
	/**
	 * Closes the menu and sends the chosen value to `onChange`.
	 *
	 * @param v - The chosen value.
	 */
	const choose = (v: T) => {
		close();
		onChange(v);
	};

	// Open upwards when there is no room for a full menu below the field.
	const below =
		anchor === null ||
		anchor.y + anchor.height + gap + styles.dropdownMenu.maxHeight <=
			window.height ||
		anchor.y < window.height / 2;
	const place =
		anchor &&
		(below
			? { top: anchor.y + anchor.height + gap }
			: { bottom: window.height - anchor.y + gap });

	return (
		<>
			<Pressable
				ref={field}
				onPress={open}
				accessibilityRole="button"
				accessibilityLabel={accessibilityLabel}
				accessibilityState={{ expanded: anchor !== null }}
				style={[styles.input, styles.dropdown, anchor && styles.inputFocus]}
			>
				<Text
					numberOfLines={1}
					style={[styles.dropdownText, !selected && styles.dropdownPlaceholder]}
				>
					{selected?.label ?? placeholder}
				</Text>
				<View style={anchor ? styles.dropdownChevOpen : styles.dropdownChev}>
					<Icon name="chev" size={20} color={colors.textMuted} />
				</View>
			</Pressable>
			<Modal
				visible={anchor !== null}
				transparent
				animationType="none"
				onRequestClose={close}
			>
				<Pressable
					style={styles.dropdownBackdrop}
					onPress={close}
					accessibilityLabel={accessibilityLabel}
				/>
				{anchor && (
					<View
						accessibilityRole="menu"
						style={[
							styles.menu,
							styles.dropdownMenu,
							place,
							{ left: anchor.x, width: anchor.width },
						]}
					>
						<ScrollView>
							{options.map((o) => {
								const on = o.value === value;
								return (
									<Pressable
										key={o.value}
										onPress={() => choose(o.value)}
										accessibilityRole="menuitem"
										accessibilityState={{ selected: on }}
										style={({ pressed }) => [
											styles.menuItem,
											styles.dropdownItem,
											pressed && styles.menuItemPressed,
										]}
									>
										<Text
											style={[styles.menuItemText, on && styles.menuItemTextOn]}
										>
											{o.label}
										</Text>
										{on && (
											<Icon name="check" size={18} color={colors.textAccent} />
										)}
									</Pressable>
								);
							})}
						</ScrollView>
					</View>
				)}
			</Modal>
		</>
	);
}
