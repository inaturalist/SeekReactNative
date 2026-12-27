import React, { useEffect, useMemo, useRef, useState } from "react";
import { View } from "react-native";
import type { NumberProp } from "react-native-svg";
import { Circle } from "react-native-svg";
import { LineChart, XAxis } from "react-native-svg-charts";

import { colors } from "../../../styles/global";
import styles from "../../../styles/species/speciesChart";
import { baseTextStyles } from "../../../styles/textStyles";
import type { ApiError, AsyncResult } from "../../../types/asyncResult";
import { loadedOr } from "../../../utility/asyncResult";
import { hasLocation } from "../../../utility/coordinates";
import { useFetchUserSettings } from "../../../utility/customHooks/useFetchUserSettings";
import type { MaybeRegion } from "../../../utility/customHooks/useRegion";
import { createShortMonthsList } from "../../../utility/dateHelpers";
import type { HistogramDataPoint } from "../../../utility/speciesDetailHelpers";
import { fetchHistogram } from "../../../utility/speciesDetailHelpers";
import SpeciesDetailCard from "../../UIComponents/SpeciesDetailCard";

interface Props {
  readonly id: number;
  readonly region: MaybeRegion;
}

const noData: HistogramDataPoint[] = [];

interface DecoratorProps {
  readonly data: HistogramDataPoint[];
  // LineChart passes these to its children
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

const SpeciesChart = ( { id, region }: Props ) => {
  const settings = loadedOr( useFetchUserSettings( ), null );
  const localSeasonality = settings?.localSeasonality;
  const [histogram, setHistogram] = useState<AsyncResult<HistogramDataPoint[], ApiError>>( { status: "loading" } );
  const data = loadedOr( histogram, noData );
  // the histogram is fetched once, the first time the settings allow it
  const fetchStarted = useRef( false );

  useEffect( ( ) => {
    // not showing chart at all if user prefers local seasonality
    // but has location permissions off
    // and is looking at a species they haven't observed before
    if ( localSeasonality && !hasLocation( region ) ) {
      return;
    }
    if ( localSeasonality === undefined || fetchStarted.current ) {
      return;
    }
    fetchStarted.current = true;
    void fetchHistogram( id, localSeasonality && hasLocation( region ) ? region : undefined )
      .then( setHistogram );
  }, [id, localSeasonality, region] );

  const xAccessor = ( { item }: { item: HistogramDataPoint } ) => item.month;
  const yAccessor = ( { item }: { item: HistogramDataPoint } ) => item.count;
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
    <SpeciesDetailCard text="species_detail.monthly_obs" hide={data.length === 0}>
      <View style={styles.chartContainer}>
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
    </SpeciesDetailCard>
  );
};

export default SpeciesChart;
