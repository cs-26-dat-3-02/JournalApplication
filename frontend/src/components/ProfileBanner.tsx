import { View, Text, StyleSheet } from "react-native";
import { palette, styles } from "../../styles";
import { fullName, initials } from "../utils/format";
import { Card, CardBody } from "./Card";

type ProfileBannerProps = {
    firstName: string;
    lastName: string;
    email: string;
    role: string;
};

export default function ProfileBanner({
    firstName,
    lastName,
    email,
    role,
}: ProfileBannerProps) {
    const name = fullName({ firstName, lastName });
    const userInitials = initials({ firstName, lastName });

    return (
        <Card style={localStyles.profileCard}>
            <CardBody>
                <View style={localStyles.profileBanner}>
                    <View style={localStyles.avatar}>
                        <Text style={localStyles.avatarText}>
                            {userInitials}
                        </Text>
                    </View>

                    <View style={localStyles.profileDetails}>
                        <Text style={styles.h2}>
                            {name}
                        </Text>

                        <Text style={[styles.text, styles.muted]}>
                            {email}
                        </Text>

                        <Text
                            style={[
                                styles.text,
                                styles.small,
                                styles.muted,
                            ]}
                        >
                            {role}
                        </Text>
                    </View>
                </View>
            </CardBody>
        </Card>
    );
}

const localStyles = StyleSheet.create({
    profileCard: {
        marginBottom: 24,
    },

    profileBanner: {
        flexDirection: "row",
        alignItems: "center",
        flexWrap: "wrap",
        gap: 20,
    },

    avatar: {
        width: 84,
        height: 84,
        borderRadius: 42,
        backgroundColor: palette.ink,
        justifyContent: "center",
        alignItems: "center",
    },

    avatarText: {
        color: palette.white,
        fontSize: 28,
        fontWeight: "500",
    },

    profileDetails: {
        flex: 1,
        minWidth: 180,
        gap: 4,
    },
});