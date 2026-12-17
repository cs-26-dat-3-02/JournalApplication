// Reusable footer for the journal note workflow.
// Supports navigation, optional info text, skip actions, and draft actions on the final step.

import { Pressable, StyleSheet, View } from "react-native";
import { colors } from "../../../../styles";
import { Text } from "../../../components/Text";
import { t } from "../../../i18n";

interface JournalFooterProps {
	backLabel: string;
	infoText?: string;
	skipLabel?: string;
	nextLabel: string;
	isFinalStep?: boolean;

	onBack: () => void;
	onSkip?: () => void;
	onNext: () => void;
	onDeleteDraft?: () => void;
	onSaveDraft?: () => void;
}

/** Shows the footer of the note flow with back, skip, next and draft buttons. */
export default function JournalFooter({
	backLabel,
	infoText,
	skipLabel,
	nextLabel,
	isFinalStep = false,
	onBack,
	onSkip,
	onNext,
	onDeleteDraft,
	onSaveDraft,
}: JournalFooterProps) {
	return (
		<View style={localStyles.fixedFooter}>
			<View style={localStyles.footer}>
				<Pressable
					onPress={onBack}
					accessibilityRole="button"
					accessibilityLabel={backLabel}
				>
					<Text style={localStyles.footerBack}>← {backLabel}</Text>
				</Pressable>

				{infoText && <Text style={localStyles.footerInfo}>{infoText}</Text>}
				<View style={localStyles.spacer} />

				{/*Optional shortcut to a later step */}
				{!isFinalStep && skipLabel && onSkip && (
					<Pressable onPress={onSkip} accessibilityRole="button">
						<Text style={localStyles.skipText}>{skipLabel}</Text>
					</Pressable>
				)}

				{/* Draft actions available on the final step*/}
				{isFinalStep && onDeleteDraft && (
					<Pressable onPress={onDeleteDraft} accessibilityRole="button">
						<Text style={localStyles.deleteText}>
							{t("newNote.deleteDraft")}
						</Text>
					</Pressable>
				)}

				{isFinalStep && onSaveDraft && (
					<Pressable
						style={localStyles.saveDraftButton}
						onPress={onSaveDraft}
						accessibilityRole="button"
					>
						<Text style={localStyles.saveDraftText}>
							{t("newNote.saveDraft")}
						</Text>
					</Pressable>
				)}
				{/* Continue to the next step or approve the journal note.*/}
				<Pressable
					style={localStyles.nextButton}
					onPress={onNext}
					accessibilityRole="button"
					accessibilityLabel={nextLabel}
				>
					<Text style={localStyles.nextButtonText}>
						{isFinalStep ? `✓ ${nextLabel}` : `${nextLabel} → `}
					</Text>
				</Pressable>
			</View>
		</View>
	);
}

const localStyles = StyleSheet.create({
	footer: {
		flexDirection: "row",
		alignItems: "center",
		paddingHorizontal: 32,
		paddingVertical: 14,
		gap: 24,
		backgroundColor: "#fff",
		borderTopWidth: 1,
		borderTopColor: "#e5dfda",
	},
	footerBack: {
		fontSize: 16,
		fontWeight: "700",
		color: "#302d29",
	},
	footerInfo: {
		color: "#81766f",
		fontSize: 14,
	},
	spacer: {
		flex: 1,
	},
	skipText: {
		color: "#302d29",
		fontSize: 15,
		fontWeight: "600",
	},

	deleteText: {
		color: "#302d29",
		fontSize: 16,
		fontWeight: "600",
	},
	saveDraftButton: {
		borderWidth: 1,
		borderColor: "#c9c1bb",
		paddingHorizontal: 22,
		paddingVertical: 12,
		borderRadius: 32,
	},
	saveDraftText: {
		color: "#302d29",
		fontSize: 16,
		fontWeight: "600",
	},
	nextButton: {
		backgroundColor: "#f47700",
		paddingHorizontal: 28,
		paddingVertical: 14,
		borderRadius: 32,
	},
	nextButtonText: {
		color: "#fff",
		fontSize: 16,
		fontWeight: "700",
	},
	fixedFooter: {
		position: "absolute" as const,
		bottom: 0,
		left: 0,
		right: 0,
		backgroundColor: colors.background,
	},
});
