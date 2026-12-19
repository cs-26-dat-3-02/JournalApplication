import { ActivityIndicator, Pressable, Text } from "react-native";

import { colors, styles } from "../../styles";
import { t } from "../i18n";

type SaveButtonProps = {
    loading: boolean;
    onPress: () => void;
    label: string;
};

export default function SaveButton({
    loading,
    onPress,
    label,
}: SaveButtonProps) {
    return (
        <Pressable
            onPress={onPress}
            disabled={loading}
            style={({ pressed }) => [
                styles.btn,
                styles.btnPrimary,
                pressed && styles.btnPrimaryPressed,
                loading && styles.btnDisabled,
            ]}
        >
            {loading && (
                <ActivityIndicator
                    size="small"
                    color={colors.textInverse}
                />
            )}

            <Text style={[styles.btnText, styles.btnPrimaryText]}>
                {loading ? t("profile.saving") : label}
            </Text>
        </Pressable>
    );
}