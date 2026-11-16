
import { Text, View, type StyleProp, type ViewStyle, type TextStyle } from "react-native";

import { styles } from "../../styles"
import React from "react";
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

interface HProps {
  style?: StyleProp<TextStyle>;
  children?: any;
}



export function H1({ style, children }: HProps) { return (<Text style={[styles.h1,style]}> {children}</Text>) }
export function H2({ style, children }: HProps) { return (<Text style={[styles.h2,style]}> {children}</Text>) }
export function H3({ style, children }: HProps) { return (<Text style={[styles.h3,style]}> {children}</Text>) }


export function Dl({ style, children }: TableProps) {
  return (
    <View style={[styles.dl, style]}>
      {children}
    </View>
  );

}

export function DlRow({ style, children }: TableProps) {
  return (
    <View style={[styles.dlRow, style]}>
      {children}
    </View>
  );
}

export function DlLabel({ style, children }: TableProps) {
  return (
    <View style={[styles.dt, styles.hlabel, style]}>
      {children}
    </View>
  );
}

export function DlDescription({ style, children }: TableProps) {
  return (
    <View style={[styles.dd, style]}>
      {children}
    </View>
  );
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