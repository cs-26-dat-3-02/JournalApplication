
import { Text, View, type StyleProp, type ViewStyle } from "react-native";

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

export function H1({ children }: { children: any }) { return (<Text style={styles.h1}> {children}</Text>) }
export function H2({ children }: { children: any }) { return (<Text style={styles.h2}> {children}</Text>) }
export function H3({ children }: { children: any }) { return (<Text style={styles.h3}> {children}</Text>) }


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