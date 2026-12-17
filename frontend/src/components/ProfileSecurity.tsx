import { Text, View, StyleSheet } from "react-native";

import { styles, colors } from "../../styles";
import { Card, CardBody, CardHead } from "./Card";
import { ProfileField, SaveButton } from "./ProfileInformation";
import { t, type TextKey } from "../i18n";

type ProfileSecurityProps = {
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
    saving: boolean;
    error: TextKey | null;
    success: TextKey | null;
    onCurrentPasswordChange: (value: string) => void;
    onNewPasswordChange: (value: string) => void;
    onConfirmPasswordChange: (value: string) => void;
    onSave: () => void;
};

export default function ProfileSecurity({
    currentPassword,
    newPassword,
    confirmPassword,
    saving,
    error,
    success,
    onCurrentPasswordChange,
    onNewPasswordChange,
    onConfirmPasswordChange,
    onSave,
}: ProfileSecurityProps) {
    return (
        <Card>
            <CardHead>
                <Text style={styles.h3}>
                    {t("profile.security")}
                </Text>
            </CardHead>

            <CardBody>
                <Text style={styles.h3}>
                    {t("profile.changePassword")}
                </Text>

                <Text style={[styles.text, styles.muted, localStyles.description]}>
                    {t("profile.passwordDescription")}
                </Text>

                <View style={styles.stack}>
                    <ProfileField
                        label={t("profile.currentPassword")}
                        value={currentPassword}
                        secureTextEntry
                        onChangeText={onCurrentPasswordChange}
                    />

                    <ProfileField
                        label={t("profile.newPassword")}
                        value={newPassword}
                        secureTextEntry
                        onChangeText={onNewPasswordChange}
                    />

                    <ProfileField
                        label={t("profile.confirmPassword")}
                        value={confirmPassword}
                        secureTextEntry
                        onChangeText={onConfirmPasswordChange}
                    />
                </View>

                <Text style={[styles.fieldHint, localStyles.hint]}>
                    {t("profile.passwordHint")}
                </Text>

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
                        label={t("profile.changePassword")}
                    />
                </View>
            </CardBody>
        </Card>
    );
}

const localStyles = StyleSheet.create({
    description: {
        marginTop: 8,
        marginBottom: 24,
    },

    hint: {
        marginTop: 12,
    },

    actions: {
        flexDirection: "row",
        justifyContent: "flex-end",
        marginTop: 24,
    },

    success: {
        color: colors.textAccent,
        marginTop: 16,
    },
});