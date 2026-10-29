import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { styles, shadows, radius, colors } from "../../../styles"


interface CardItem {
  label: React.JSX.Element | null,
  contents: React.JSX.Element | null
}

export default function CardTable({ labels, items }: { labels: React.JSX.Element[], items: React.JSX.Element[] }) {

  let convertedList: CardItem[] = new Array(0);
  for (let i = 0; i < Math.max(labels.length, items.length); i++) {

    const temporary: CardItem = { contents: (i < items.length) ? items[i] : null, label: (i < labels.length) ? labels[i] : null }
    convertedList.push(temporary);

  }


  return (
    <View style={styles.dl}>
      {
        convertedList.map((e, i) => {
          return (
            <CardRow key={i} item={e} />
          );
        })
      }
    </View>
  );

}


function CardRow({ item }: { item: CardItem }) {
  return (
    <View style={styles.dlRow}>
      {item.label}
      <View style={styles.ddBlock}>
        {item.contents}
      </View>
    </View>);

}
