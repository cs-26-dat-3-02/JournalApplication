import { useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";

import { colors, styles } from "../../styles";

type ProfileFieldProps = {
    label: string;
    value: string;
    onChangeText: (value: string) => void;
    editable?: boolean;
    secureTextEntry?: boolean;
    placeholder?: string;
    keyboardType?: "default" | "email-address" | "phone-pad";
};

export default function ProfileField({
    label,
    value,
    onChangeText,
    editable = true,
    secureTextEntry = false,
    placeholder,
    keyboardType = "default",
}: ProfileFieldProps) {
    const [focused, setFocused] = useState(false);

    return (
        <View style={styles.field}>
            <Text style={styles.fieldLabel}>{label}</Text>

            <TextInput
                value={value}
                onChangeText={onChangeText}
                editable={editable}
                secureTextEntry={secureTextEntry}
                placeholder={placeholder}
                keyboardType={keyboardType}
                autoCapitalize={
                    secureTextEntry || keyboardType === "email-address"
                        ? "none"
                        : "sentences"
                }
                placeholderTextColor={colors.textPlaceholder}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                style={[
                    styles.input,
                    focused && styles.inputFocus,
                    !editable && localStyles.disabledInput,
                ]}
            />
        </View>
    );
}

const localStyles = StyleSheet.create({
    disabledInput: {
        backgroundColor: colors.surfaceNeutral,
        color: colors.textMuted,
    },
});