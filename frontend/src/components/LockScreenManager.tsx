import React, { useEffect, useState } from "react";
import { Modal, Pressable, Text, TextInput, View } from "react-native";
import { getMe, setOnLockScreen, unlock } from "../api/accessControl";
import { useAuth } from "../auth/AuthContext";
import { t } from "../i18n";
import { colors, styles } from "../../styles";

export function LockScreenManager() {
    const { me, setMe } = useAuth();
    const [locked, setLocked] = useState(false);
    const [password, setPassword] = useState("");
    const [error, setError] = useState<string | null>(null);
    const [submitting, setSubmitting] = useState(false);
    const [focused, setFocused] = useState(false);

    useEffect(() => {
        setOnLockScreen(() => {
            setPassword("");
            setError(null);
            setFocused(false);
            setLocked(true);
        });
        return () => setOnLockScreen(null);
    }, []);

    async function handleUnlock() {
        if (!password.trim() || submitting) return;
        setSubmitting(true);
        setError(null);
        try {
            await unlock(password);
            if (!me) {
                const user = await getMe().catch(() => null);
                if (user) setMe(user);
            }
            setPassword("");
            setLocked(false);
        } catch {
            setError(t("lock.wrongPassword"));
        } finally {
            setSubmitting(false);
        }
    }

    return (
        <Modal
            visible={locked}
            transparent
            animationType="fade"
            onRequestClose={() => { }}
        >
            <View style={styles.dialog}>
                <View style={styles.dialogPanel}>
                    <Text style={[styles.h2, styles.dialogTitle]}>{t("lock.title")}</Text>
                    <Text style={[styles.text, styles.muted]}>
                        {t("lock.subtitle")}
                    </Text>

                    <View style={[styles.field, { marginTop: 20 }]}>
                        <Text style={styles.fieldLabel}>{t("lock.passwordLabel")}</Text>
                        <TextInput
                            style={[styles.input, focused && styles.inputFocus]}
                            value={password}
                            onChangeText={setPassword}
                            placeholder={t("lock.passwordPlaceholder")}
                            placeholderTextColor={colors.textPlaceholder}
                            secureTextEntry
                            autoFocus
                            editable={!submitting}
                            onFocus={() => setFocused(true)}
                            onBlur={() => setFocused(false)}
                            onSubmitEditing={handleUnlock}
                        />
                        {error && <Text style={[styles.text, styles.small, styles.fieldError]}>{error}</Text>}
                    </View>

                    <View style={styles.dialogActions}>
                        <Pressable
                            style={({ pressed }) => [
                                styles.btn,
                                styles.btnPrimary,
                                pressed && styles.btnPrimaryPressed,
                                submitting && styles.btnDisabled,
                            ]}
                            onPress={handleUnlock}
                            disabled={submitting}
                        >
                            <Text style={[styles.btnText, styles.btnPrimaryText]}>
                                {submitting ? t("lock.unlocking") : t("lock.unlock")}
                            </Text>
                        </Pressable>
                    </View>
                </View>
            </View>
        </Modal>
    );
}