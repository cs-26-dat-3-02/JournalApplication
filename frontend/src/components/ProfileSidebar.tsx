import type { ComponentType } from "react";
import { LogOut } from "lucide-react-native";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { colors, radius, styles } from "../../styles";

type SidebarIcon = ComponentType<{
  size?: number;
  color?: string;
}>;

export type SidebarItem<T extends string> = {
  key: T;
  label: string;
  icon: SidebarIcon;
};

type ProfileSidebarProps<T extends string> = {
  items: readonly SidebarItem<T>[];
  activeItem: T;
  onSelect: (item: T) => void;
  onLogout: () => void;
  loggingOut?: boolean;
  logoutLabel: string;
};

export default function ProfileSidebar<T extends string>({
  items,
  activeItem,
  onSelect,
  onLogout,
  loggingOut = false,
  logoutLabel,
}: ProfileSidebarProps<T>) {
  return (
    <View style={localStyles.sidebar}>
      {items.map(({ key, label, icon: Icon }) => {
        const active = activeItem === key;

        return (
          <Pressable
            key={key}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            onPress={() => onSelect(key)}
            style={({ pressed }) => [
              localStyles.item,
              active && localStyles.active,
              pressed && styles.menuItemPressed,
            ]}
          >
            <Icon
              size={20}
              color={active ? colors.textAccent : colors.text}
            />

            <Text
              style={[
                styles.menuItemText,
                active && localStyles.activeText,
              ]}
            >
              {label}
            </Text>
          </Pressable>
        );
      })}

      <View style={styles.divider} />

      <Pressable
        accessibilityRole="button"
        onPress={onLogout}
        disabled={loggingOut}
        style={({ pressed }) => [
          localStyles.item,
          pressed && styles.menuItemPressed,
          loggingOut && styles.btnDisabled,
        ]}
      >
        <LogOut size={20} color={colors.text} />

        <Text style={styles.menuItemText}>
          {logoutLabel}
        </Text>
      </Pressable>
    </View>
  );
}

const localStyles = StyleSheet.create({
  sidebar: {
    width: "100%",
    padding: 10,
    gap: 4,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
  },

  item: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: radius.sm,
  },

  active: {
    backgroundColor: colors.surfaceSoft,
  },

  activeText: {
    color: colors.textAccent,
  },
});