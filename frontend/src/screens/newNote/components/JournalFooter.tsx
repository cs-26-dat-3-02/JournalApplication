import React from "react";
import {View, Pressable, Text, StyleSheet} from "react-native";
import { styles, colors } from "../../../../styles";

interface JournalFooterProps {
    backLabel: string;
    infoText?: string;
    skipLabel? : string;
    nextLabel: string;

    onBack: () => void;
    onSkip?: () => void;
    onNext: () => void;
}


 export default function JournalFooter({
    backLabel,
    infoText,
    skipLabel,
    nextLabel,
    onBack,
    onSkip,
    onNext,
 }: JournalFooterProps) {

    return (
        <View style={localStyles.fixedFooter}>
            <View style={localStyles.footer}>
            <Pressable onPress={onBack}>
                <Text style={localStyles.footerBack}>
                ← {backLabel}   
                </Text>
            </Pressable>
            {infoText && (
                <Text style={localStyles.footerInfo}>
                    {infoText}
                </Text>
            )}
            <View style={localStyles.spacer} />
            {skipLabel && onSkip && (
                <Pressable onPress={onSkip}>
                    <Text style={localStyles.skipText}>
                        {skipLabel}
                    </Text>
                    </Pressable>
            )}

            <Pressable style={localStyles.nextButton}
            onPress={onNext}>

            <Text style={localStyles.nextButtonText}>
                {nextLabel} →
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