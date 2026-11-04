import React from "react"
import { Pressable, StyleProp, StyleSheet, Text, View, ViewStyle } from "react-native"
import { styles, shadows, radius, colors } from "../../../styles"


export function Card({ style, children }: { style?: StyleProp<ViewStyle> | undefined, children: React.JSX.Element[] | React.JSX.Element }) {
  return (
    <View style={[styles.card, style]}>
      {children}
    </View>
  );
}

export function CardHead({ style, children }: { style?: StyleProp<ViewStyle> | undefined, children: React.JSX.Element[] | React.JSX.Element }) {

  return (<View style={[styles.cardHead, style]}>
    {children}
  </View>);
}

export function CardBody({ style, children }: { style?: StyleProp<ViewStyle> | undefined, children: React.JSX.Element[] | React.JSX.Element }) {
  return (
    <View style={[styles.cardBody, style]}>
      {children}
    </View>);
}

export function CardFoot({ style, children }: { style?: StyleProp<ViewStyle> | undefined, children: React.JSX.Element[] | React.JSX.Element }) {
  return (
    <View style={[styles.cardFoot, style]}>
      {children}
    </View>);
}