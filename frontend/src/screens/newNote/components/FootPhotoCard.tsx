import { Text, View, StyleSheet, Pressable, } from "react-native";
import { styles, colors } from "../../../../styles";
import type { FileReference, View as FootView} from "../../../types/common";
import type { Side } from  "../../../types/foot";
import FootImage from "../../../components/FootImage";
import { Marker } from "../../../components/FootImage";

interface Props {
    side: Side;
    view: FootView;
    title: string;
    photo: FileReference | null;
    onTakePhoto: () => void;
    onUseDrawing: () => void;
}
 export default function FootPhotoCard({
    side,
    view,
    title,
    photo,
    onTakePhoto,
    onUseDrawing,
 }: Props) {
    const markers: Marker[] = [];
    
    return (
        <View style={localStyles.photoColumn}>
            <Text style={styles.h3}>{title}</Text>

            <View style= {localStyles.imageContainer}>
            <FootImage
            side={side}
            view={view}
            photo={photo}
            markers={markers}
            width={180}
            />
            <View style={localStyles.status}>
            <Text style={localStyles.statusText}>
                {photo ? "Foto taget" : "Fodgrafik"}
            </Text>
        </View>
        </View>

        <Pressable
            style={[
                localStyles.photoButton,
                photo && localStyles.primaryButton,
            ]}
            onPress={onTakePhoto}
            >
                <Text style={[
                    localStyles.buttonText,
                    photo && localStyles.primaryButtonText,
                ]}
                >
                    {photo ? "📷 Tag igen" : "📷 Tag billede i stedet"}
                </Text>
            </Pressable>
            {photo && (
                <Pressable style={localStyles.drawingButton}
                onPress={onUseDrawing}
                >
                    <Text style={localStyles.buttonText}>
                        Brug fodgrafik
                    </Text>
                </Pressable>
            )}
        </View>
    );
}

const localStyles = StyleSheet.create({
    photoColumn: {
        flex: 1,
        gap: 10,
        minWidth: 0,
    },

    imageContainer: {
        position: "relative",
        alignItems: "center",
        justifyContent: "center",
        backgroundColor: "#f4f0ec",
        borderRadius: 14,
        overflow: "hidden",
        minHeight: 260,
    },
    status: {
        position: "absolute",
        bottom: 10,
        left: 10,
        backgroundColor: "#ffffff",
        borderRadius: 20,
        paddingHorizontal: 10,
        paddingVertical: 6, 
    },

    statusText: {
        fontSize: 12,
    },

    primaryButton: {
         backgroundColor: "#ffffff",
    },

    buttonText: {
        fontSize: 14,
        fontWeight: "500",
        textAlign: "center",
    },
    primaryButtonText: {
        color: "#222222",
    },
    drawingButton: {
        minHeight: 40,
        justifyContent: "center",
         alignItems: "center",
    },

    photoButton: {
         minHeight: 46,
         borderRadius: 20,
         borderWidth: 1,
         borderColor: "#d6d0cb",
         justifyContent: "center",
         alignItems: "center",
         paddingHorizontal: 6,
    }
});