// The close-up photos of a finding at one registration, shown as a thumbnail
// of the first with a count. Pressing it opens a dialog with all of them
// enlarged, one under the other, each with the time it was taken. Used on a
// finding's development page, one per registration.
import { useState } from "react";
import {
	Modal,
	Pressable,
	ScrollView,
	StyleSheet,
	useWindowDimensions,
	View,
} from "react-native";
import { colors, styles } from "../../styles";
import { fileUrl } from "../api/http";
import { t, tn } from "../i18n";
import type { CloseUpImage } from "../types/foot";
import { formatDateTime } from "../utils/format";
import AuthImage from "./AuthImage";
import Icon from "./Icon";
import { Text } from "./Text";

interface Props {
	images: CloseUpImage[];
	/** Shown in the viewer, e.g. the finding's name and placement. */
	title: string;
	size?: number;
}

/** Thumbnail of a registration's close-ups. Pressing it shows them all. */
export default function CloseUps({ images, title, size = 84 }: Props) {
	const [open, setOpen] = useState(false);
	const { width } = useWindowDimensions();
	const first = images[0];
	if (!first) return null;
	const big = Math.min(560, width - 104);

	return (
		<>
			<Pressable
				onPress={() => setOpen(true)}
				accessibilityRole="button"
				accessibilityLabel={tn("closeUps.show", images.length)}
				style={({ pressed }) => [
					css.thumb,
					{ width: size, height: size },
					pressed && css.pressed,
				]}
			>
				<AuthImage
					source={{ uri: fileUrl(first.file) }}
					style={{ width: size, height: size }}
					resizeMode="cover"
				/>
				{images.length > 1 && (
					<View style={css.count}>
						<Text style={css.countText}>{images.length}</Text>
					</View>
				)}
			</Pressable>

			<Modal
				visible={open}
				transparent
				animationType="fade"
				onRequestClose={() => setOpen(false)}
			>
				<View style={styles.dialog}>
					<View style={[styles.dialogPanel, styles.dialogPanelWide]}>
						<Text style={[styles.h2, styles.dialogTitle, css.title]}>
							{title}
						</Text>
						<Pressable
							onPress={() => setOpen(false)}
							accessibilityRole="button"
							accessibilityLabel={t("closeUps.close")}
							style={({ pressed }) => [
								styles.iconBtn,
								styles.dialogClose,
								pressed && styles.iconBtnPressed,
							]}
						>
							<Icon name="x" size={22} />
						</Pressable>
						<ScrollView contentContainerStyle={css.list}>
							{images.map((img) => (
								<View key={img.id} style={css.figure}>
									<AuthImage
										source={{ uri: fileUrl(img.file) }}
										style={[css.big, { width: big, height: big }]}
										resizeMode="contain"
									/>
									<Text style={[styles.xs, styles.muted]}>
										{t("closeUps.taken", {
											date: formatDateTime(img.timestamp),
										})}
									</Text>
								</View>
							))}
						</ScrollView>
					</View>
				</View>
			</Modal>
		</>
	);
}

const css = StyleSheet.create({
	thumb: {
		borderRadius: 12,
		overflow: "hidden",
		backgroundColor: colors.background,
	},
	pressed: {
		opacity: 0.8,
	},
	count: {
		position: "absolute",
		right: 6,
		bottom: 6,
		minWidth: 24,
		height: 24,
		alignItems: "center",
		justifyContent: "center",
		paddingHorizontal: 6,
		borderRadius: 999,
		backgroundColor: colors.surface,
	},
	countText: {
		fontSize: 13,
		fontWeight: "700",
		color: colors.textStrong,
	},
	title: {
		paddingRight: 48,
	},
	list: {
		alignItems: "center",
		gap: 20,
	},
	figure: {
		gap: 6,
	},
	big: {
		borderRadius: 12,
		backgroundColor: colors.background,
	},
});
