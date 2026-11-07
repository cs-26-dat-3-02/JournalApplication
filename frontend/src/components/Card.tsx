import React from "react"
import { StyleProp, View, ViewStyle } from "react-native"
import { styles } from "../../styles"

interface CardProps {
  style?: StyleProp<ViewStyle>,
  children: React.ReactNode,

}


export function Card({ style, children }: CardProps) {
  return (
    <View style={[styles.card, style]}>
      {children}
    </View>
  );
}

export function CardHead({ style, children }: CardProps) {

  return (<View style={[styles.cardHead, style]}>
    {children}
  </View>);
}

export function CardBody({ style, children }: CardProps) {
  return (
    <View style={[styles.cardBody, style]}>
      {children}
    </View>);
}

export function CardFooter({ style, children }: CardProps) {
  return (
    <View style={[styles.cardFoot, style]}>
      {children}
    </View>);
}