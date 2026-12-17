import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View, } from "react-native";
import { LockKeyhole, UserRound } from "lucide-react-native";
import { colors, styles } from "../../../styles";
import ProfileSidebar, { type SidebarItem } from "../../components/ProfileSidebar";
import ProfileBanner from "../../components/ProfileBanner";
import ProfileInformation, { type ProfileForm } from "../../components/ProfileInformation";
import ProfileSecurity from "../../components/ProfileSecurity";
import { useAuth } from "../../auth/AuthContext";
import { getMe, logOut } from "../../api/accessControl";
import { getProfile, updateProfile, changePassword } from "../../api/profileAdministration";
import { t, type TextKey, useLanguage } from "../../i18n";
import type { PersonData, Role } from "../../types/organisation";

type ProfileSection = "information" | "security";

type ProfileScreenProps = {
    onBack: () => void;
    onProfileUpdated?: () => void;
};

const roleLabels: Record<Role, TextKey> = {
    fcp: "header.role.fcp",
    clinicAdmin: "header.role.clinicAdmin",
    systemAdmin: "header.role.systemAdmin",
};

const sidebarItems: SidebarItem<ProfileSection>[] = [
    {
        key: "information",
        label: "profile.information",
        icon: UserRound,
    },
    {
        key: "security",
        label: "profile.security",
        icon: LockKeyhole,
    },
];

function toForm(data: PersonData): ProfileForm {
    return {
        firstName: data.firstName,
        lastName: data.lastName,
        email: data.email,
        phone: data.phone?.replace(/\s/g, "") ?? "",
        address: data.address ?? "",
        dateOfBirth: data.dateOfBirth ?? "",
    };
}

export default function ProfileScreen({
    onBack,
    onProfileUpdated,
}: ProfileScreenProps) {
    const { me, setMe } = useAuth();
    const { width } = useWindowDimensions();

    useLanguage();

    const compact = width < 850;

    const [section, setSection] =
        useState<ProfileSection>("information");

    const [profile, setProfile] = useState<PersonData | null>(null);
    const [form, setForm] = useState<ProfileForm | null>(null);

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [loggingOut, setLoggingOut] = useState(false);

    const [error, setError] = useState<TextKey | null>(null);
    const [success, setSuccess] = useState<TextKey | null>(null);

    const [currentPassword, setCurrentPassword] = useState("");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");

    const translatedSidebarItems = sidebarItems.map((item) => ({
        ...item,
        label: t(item.label as TextKey),
    }));

    useEffect(() => {
        let active = true;

        getProfile()
            .then((data) => {
                if (!active) return;

                setProfile(data);
                setForm(toForm(data));
            })
            .catch(() => {
                if (active) {
                    setError("profile.loadError");
                }
            })
            .finally(() => {
                if (active) setLoading(false);
            });

        return () => {
            active = false;
        };
    }, []);

    function updateField(
        field: keyof ProfileForm,
        value: string
    ) {
        setForm((previous) =>
            previous
                ? { ...previous, [field]: value }
                : previous
        );

        setError(null);
        setSuccess(null);
    }

    function selectSection(next: ProfileSection) {
        setSection(next);
        setError(null);
        setSuccess(null);
    }

    async function handleSaveProfile() {
        if (!form || saving) return;

        setError(null);
        setSuccess(null);

        if (
            !form.firstName.trim() ||
            !form.lastName.trim() ||
            !form.email.trim()
        ) {
            setError("profile.requiredFields");
            return;
        }

        const date = form.dateOfBirth.trim();

        if (date) {
            const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);

            if (!match) {
                setError("profile.dateFormatError");
                return;
            }

            const year = Number(match[1]);
            const month = Number(match[2]);
            const day = Number(match[3]);

            const parsed = new Date(0);
            parsed.setUTCFullYear(year, month - 1, day);

            if (
                parsed.getUTCFullYear() !== year ||
                parsed.getUTCMonth() !== month - 1 ||
                parsed.getUTCDate() !== day
            ) {
                setError("profile.dateInvalid");
                return;
            }
        }

        try {
            setSaving(true);

            const data = {
                firstName: form.firstName.trim(),
                lastName: form.lastName.trim(),
                email: form.email.trim(),
                phone: form.phone.replace(/\s/g, ""),
                address: form.address.trim(),
                dateOfBirth: date || null,
            } as PersonData;

            await updateProfile(data);

            const updatedMe = await getMe();

            if (updatedMe) {
                setMe(updatedMe);
            }

            const updatedProfile = await getProfile();

            setProfile(updatedProfile);
            setForm(toForm(updatedProfile));

            onProfileUpdated?.();

            setSuccess("profile.saved");
        } catch {
            setError("profile.saveError");
        } finally {
            setSaving(false);
        }
    }

    async function handleChangePassword() {
        if (saving) return;

        setError(null);
        setSuccess(null);

        if (!currentPassword || !newPassword || !confirmPassword) {
            setError("profile.passwordRequired");
            return;
        }

        if (newPassword !== confirmPassword) {
            setError("profile.passwordMismatch");
            return;
        }

        try {
            setSaving(true);

            await changePassword(currentPassword, newPassword);

            setCurrentPassword("");
            setNewPassword("");
            setConfirmPassword("");

            setSuccess("profile.passwordChanged");
        } catch {
            setError("profile.passwordError");
        } finally {
            setSaving(false);
        }
    }

    async function handleLogout() {
        if (loggingOut) return;

        try {
            setLoggingOut(true);
            setError(null);

            await logOut();

            setMe(null);
        } catch {
            setError("profile.logoutError");
        } finally {
            setLoggingOut(false);
        }
    }

    if (loading) {
        return (
            <View style={[styles.screen, localStyles.center]}>
                <ActivityIndicator
                    size="large"
                    color={colors.accent}
                />
            </View>
        );
    }

    if (!profile || !form) {
        return (
            <View style={[styles.screen, localStyles.center]}>
                <Text style={styles.text}>
                    {error ? t(error) : t("profile.loadError")}
                </Text>

                <Pressable onPress={onBack}>
                    <Text style={styles.linkBtn}>
                        {t("profile.back")}
                    </Text>
                </Pressable>
            </View>
        );
    }

    const dateLocked = Boolean(profile.dateOfBirth);

    return (
        <View style={styles.screen}>
            <ScrollView contentContainerStyle={styles.page}>
                <Pressable
                    onPress={onBack}
                    style={localStyles.back}
                >
                    <Text style={styles.linkBtn}>
                        ← {t("profile.back")}
                    </Text>
                </Pressable>
                <View style={styles.pageHead}>
                    <View>
                        <Text style={styles.h1}>
                            {t("profile.title")}
                        </Text>

                        <Text style={[styles.text, styles.pageSub]}>
                            {t("profile.subtitle")}
                        </Text>
                    </View>
                </View>
                <ProfileBanner
                    firstName={profile.firstName}
                    lastName={profile.lastName}
                    email={profile.email}
                    role={me ? t(roleLabels[me.role]) : ""}
                />
                <View
                    style={[
                        localStyles.layout,
                        compact && localStyles.layoutCompact,
                    ]}
                >
                    <View
                        style={[
                            localStyles.sidebarColumn,
                            compact && localStyles.sidebarCompact,
                        ]}
                    >
                        <ProfileSidebar
                            items={translatedSidebarItems}
                            activeItem={section}
                            onSelect={selectSection}
                            onLogout={handleLogout}
                            loggingOut={loggingOut}
                            logoutLabel={t("profile.logout")}
                        />
                    </View>
                    <View style={localStyles.content}>
                        {section === "information" ? (
                            <ProfileInformation
                                form={form}
                                dateLocked={dateLocked}
                                saving={saving}
                                error={error}
                                success={success}
                                onChangeField={updateField}
                                onSave={handleSaveProfile}
                            />
                        ) : (
                            <ProfileSecurity
                                currentPassword={currentPassword}
                                newPassword={newPassword}
                                confirmPassword={confirmPassword}
                                saving={saving}
                                error={error}
                                success={success}
                                onCurrentPasswordChange={setCurrentPassword}
                                onNewPasswordChange={setNewPassword}
                                onConfirmPasswordChange={setConfirmPassword}
                                onSave={handleChangePassword}
                            />
                        )}
                    </View>
                </View>
            </ScrollView>
        </View>
    );
}

const localStyles = StyleSheet.create({
    center: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        gap: 20,
    },

    back: {
        alignSelf: "flex-start",
        marginBottom: 20,
    },

    layout: {
        flexDirection: "row",
        alignItems: "flex-start",
        gap: 24,
    },

    layoutCompact: {
        flexDirection: "column",
    },

    sidebarColumn: {
        width: 260,
    },

    sidebarCompact: {
        width: "100%",
    },

    content: {
        flex: 1,
        minWidth: 0,
        width: "100%",
    },
});