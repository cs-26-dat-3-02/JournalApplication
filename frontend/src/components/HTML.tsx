import type React from "react";
import {
	type StyleProp,
	Text,
	type TextStyle,
	View,
	type ViewStyle,
} from "react-native";
import { styles } from "../../styles";

// import {
//   Pressable,
//   StyleSheet,
//   Text,
//   View,
//   type StyleProp,
//   type ViewStyle,
// } from "react-native";

interface TableProps {
	style?: StyleProp<ViewStyle>;
	children?: React.ReactNode;
}

interface HeadingProps {
	style?: StyleProp<TextStyle>;
	children?: React.ReactNode;
}

/** Shows a main heading, like HTML's `<h1>`. */
export function H1({ style, children }: HeadingProps) {
	return <Text style={[styles.h1, style]}>{children}</Text>;
}
/** Shows a section heading, like HTML's `<h2>`. */
export function H2({ style, children }: HeadingProps) {
	return <Text style={[styles.h2, style]}>{children}</Text>;
}
/** Shows a small heading, like HTML's `<h3>`. */
export function H3({ style, children }: HeadingProps) {
	return <Text style={[styles.h3, style]}>{children}</Text>;
}

/** Shows a list of labels and values, like HTML's `<dl>`. */
export function Dl({ style, children }: TableProps) {
	return <View style={[styles.dl, style]}>{children}</View>;
}

/** Shows one row in a `Dl`. */
export function DlRow({ style, children }: TableProps) {
	return <View style={[styles.dlRow, style]}>{children}</View>;
}

/** Shows the label in a `DlRow`, like HTML's `<dt>`. */
export function DlLabel({ style, children }: TableProps) {
	return <View style={[styles.dt, styles.hlabel, style]}>{children}</View>;
}

/** Shows the value in a `DlRow`, like HTML's `<dd>`. */
export function DlDescription({ style, children }: TableProps) {
	return <View style={[styles.dd, style]}>{children}</View>;
}

/*
      <View style={styles.groups}>
        {groups.map((group) => (
          <View key={group.category} style={styles.groupRow}>
            <View style={styles.labelCol}>
              {group.icon}
              <Text style={styles.label}>{group.label}</Text>
            </View>

            <View style={styles.entriesCol}>
              {group.entries.map((entry) => (
                <EntryItem key={String(entry)} entry={entry} />
              ))}
            </View>
          </View>
        ))}
      </View>

*/
