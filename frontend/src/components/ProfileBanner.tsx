import { View, Text, StyleSheet } from "react-native";
import { colors, styles } from "../../styles";
import { Avatar } from "./Avatar";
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
    return (
        <Card style={localStyles.profileCard}>
            <CardBody>
                <View style={localStyles.profileBanner}>
                    <Avatar
                        firstname={firstName}
                        lastname={lastName}
                        size={84}
                    />

                    <View style={localStyles.profileDetails}>
                        <Text style={styles.h2}>
                            {firstName} {lastName}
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

    profileDetails: {
        flex: 1,
        minWidth: 180,
        gap: 4,
    },
});