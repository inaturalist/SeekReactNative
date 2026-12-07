import React, { useMemo } from "react";
import { View } from "react-native";
import type { NumberProp } from "react-native-svg";
import { Circle } from "react-native-svg";
import { LineChart, XAxis } from "react-native-svg-charts";

import { colors } from "../../styles/global";
import styles from "../../styles/species/speciesChart";
import { baseTextStyles } from "../../styles/textStyles";
import { createShortMonthsList } from "../../utility/dateHelpers";

interface Datum {
  month: number;
  count: number;
}
interface Props {
  readonly data: Datum[];
}

interface DecoratorProps {
  readonly data: Datum[];
  // injected by LineChart into its children
  x?: ( _: number ) => NumberProp;
  y?: ( _: number ) => NumberProp;
}

const Decorator = ( { data, x, y }: DecoratorProps ) => x && y && data.map( ( value ) => (
  <Circle
    key={`circle-${value.month}`}
    cx={x( value.month )}
    cy={y( value.count )}
    fill={colors.seekiNatGreen}
    r={4}
  />
) );

const SeekYearInReviewChart = ( { data }: Props ) => {
  const xAccessor = ( { item }: { item: Datum } ) => item.month;
  const yAccessor = ( { item }: { item: Datum } ) => item.count;
  const lineChartSvg = { stroke: colors.seekForestGreen };

  const xAxis = useMemo( ( ) => {
    const allMonths = createShortMonthsList();
    const formatXAxis = ( index: number ) => allMonths[index];
    const formatLabel = ( value: number ) => formatXAxis( value - 1 );
    return (
      <XAxis
        contentInset={styles.xAxisWidth}
        data={data}
        formatLabel={formatLabel}
        svg={baseTextStyles.chartAxis}
        xAccessor={xAccessor}
      />
    );
  }, [data] );

  return (
    <View
      testID="year-in-review-chart-container"
      style={styles.chartContainer}
    >
      <LineChart
        contentInset={styles.chartInset}
        data={data}
        style={styles.chart}
        svg={lineChartSvg}
        xAccessor={xAccessor}
        yAccessor={yAccessor}
      >
        <Decorator data={data} />
      </LineChart>
      {xAxis}
    </View>
  );
};

export default SeekYearInReviewChart;
