import { Text, View, ScrollView } from "react-native";
import { colors } from "../../../styles"

// TODO: Add fonts to stylesheet

export function Avatar({ firstname, lastname, light, size = 70 }: { firstname: string, lastname: string, light?: boolean, size?: number }) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: light ? colors.pastel : colors.brown,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Text
        style={{
          color: light ? colors.brown : colors.white,
          fontSize: size * 0.35,
        }}
      >
        {firstname.at(0) + "." + lastname.at(0)}
      </Text>
    </View>
  );
}