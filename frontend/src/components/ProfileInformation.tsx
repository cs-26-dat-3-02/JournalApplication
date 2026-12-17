import { useState } from "react";
import {
    ActivityIndicator,
    Pressable,
    StyleSheet,
    Text,
    TextInput,
    View,
} from "react-native";

import { colors, styles } from "../../styles";
import { Card, CardBody, CardHead } from "./Card";
import { t, type TextKey } from "../i18n";

import type { PersonData } from "../types/organisation";

export type ProfileForm = Omit<
    PersonData,
    "phone" | "address" | "dateOfBirth"
> & {
    phone: string;
    address: string;
    dateOfBirth: string;
};

type ProfileInformationProps = {
    form: ProfileForm;
    dateLocked: boolean;
    saving: boolean;
    error: TextKey | null;
    success: TextKey | null;
    onChangeField: (
        field: keyof ProfileForm,
        value: string
    ) => void;
    onSave: () => void;
};

export default function ProfileInformation({
    form,
    dateLocked,
    saving,
    error,
    success,
    onChangeField,
    onSave,
}: ProfileInformationProps) {
    return (
        <Card>
            <CardHead>
                <Text style={styles.h3}>
                    {t("profile.information")}
                </Text>
            </CardHead>

            <CardBody>
                <View style={styles.formGrid}>
                    <ProfileField
                        label={t("profile.firstName")}
                        value={form.firstName}
                        onChangeText={(value) =>
                            onChangeField("firstName", value)
                        }
                    />

                    <ProfileField
                        label={t("profile.lastName")}
                        value={form.lastName}
                        onChangeText={(value) =>
                            onChangeField("lastName", value)
                        }
                    />

                    <ProfileField
                        label={t("profile.email")}
                        value={form.email}
                        keyboardType="email-address"
                        onChangeText={(value) =>
                            onChangeField("email", value)
                        }
                    />

                    <ProfileField
                        label={t("profile.phone")}
                        value={form.phone}
                        keyboardType="phone-pad"
                        onChangeText={(value) =>
                            onChangeField(
                                "phone",
                                value.replace(/\s/g, "")
                            )
                        }
                    />

                    <ProfileField
                        label={t("profile.address")}
                        value={form.address}
                        onChangeText={(value) =>
                            onChangeField("address", value)
                        }
                    />

                    <ProfileField
                        label={t("profile.dateOfBirth")}
                        value={form.dateOfBirth}
                        editable={!dateLocked}
                        placeholder="YYYY-MM-DD"
                        onChangeText={(value) =>
                            onChangeField("dateOfBirth", value)
                        }
                    />
                </View>

                {dateLocked && (
                    <Text
                        style={[
                            styles.fieldHint,
                            { marginTop: 12 },
                        ]}
                    >
                        {t("profile.dateLocked")}
                    </Text>
                )}

                {error && (
                    <Text style={[styles.text, styles.fieldError]}>
                        {t(error)}
                    </Text>
                )}

                {success && (
                    <Text style={[styles.text, localStyles.success]}>
                        {t(success)}
                    </Text>
                )}

                <View style={localStyles.actions}>
                    <SaveButton
                        loading={saving}
                        onPress={onSave}
                        label={t("profile.save")}
                    />
                </View>
            </CardBody>
        </Card>
    );
}

type ProfileFieldProps = {
    label: string;
    value: string;
    onChangeText: (value: string) => void;
    editable?: boolean;
    secureTextEntry?: boolean;
    placeholder?: string;
    keyboardType?: "default" | "email-address" | "phone-pad";
};

export function ProfileField({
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

export function SaveButton({
    loading,
    onPress,
    label,
}: {
    loading: boolean;
    onPress: () => void;
    label: string;
}) {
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

const localStyles = StyleSheet.create({
    actions: {
        flexDirection: "row",
        justifyContent: "flex-end",
        marginTop: 24,
    },

    disabledInput: {
        backgroundColor: colors.surfaceNeutral,
        color: colors.textMuted,
    },

    success: {
        color: colors.textAccent,
        marginTop: 16,
    },
});