import * as React from "react";
import { View } from "react-native";

import { viewStyles } from "../../styles/badges/achievements";

interface Badge {
  name: string;
  earnedIconName?: string | null;
}

interface Props<T extends Badge> {
  data: T[];
  renderItem: ( item: T ) => React.ReactElement<any>;
}

const BadgeContainer = <T extends Badge>( { data, renderItem }: Props<T> ) => (
  <View testID="badge-container" style={viewStyles.imageContainer}>
    {data.filter( Boolean ).map( ( item, index ) => (
      <View key={`${item.name}-${item.earnedIconName}-${index}`}>
        {renderItem( item )}
      </View>
    ) )}
  </View>
);

export default BadgeContainer;
