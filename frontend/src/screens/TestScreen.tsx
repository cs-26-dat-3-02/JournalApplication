import { View, Text } from "react-native";
import Icon from "../components/Icon";
import { type IconName, iconSvgs } from "../assets/icons";





export function TestScreen(){

  return (
    <View style={{flex: 1, flexDirection: "column", padding: 10}}>
      <AllIcons size={10}/>
      <AllIcons size={20}/>
      <AllIcons size={30}/>
      <AllIcons size={40}/>
      <AllIcons size={50}/>
    </View>
  );
}


function AllIcons({size}: {size?: number}){
  const icons = Object.keys(iconSvgs) as IconName[];

  return (
    <View style={{flex: 1, flexDirection: "row", padding: 10}}>
    <Text>{`size: ${size}`}</Text>
     {
        icons.map((e)=>
        (<View key={e} style={{padding: 10}}>
          <Text>{e}</Text>
          <Icon name={e} size={size}/>
        </View>
        )
        )
      }
    </View>
    )


}