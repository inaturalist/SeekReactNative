import React, { useEffect, useRef, useState } from "react";

import type { ApiError, AsyncResult } from "../../../types/asyncResult";
import { loadedOr } from "../../../utility/asyncResult";
import { hasLocation } from "../../../utility/coordinates";
import { useFetchUserSettings } from "../../../utility/customHooks/useFetchUserSettings";
import type { MaybeRegion } from "../../../utility/customHooks/useRegion";
import type { HistogramDataPoint } from "../../../utility/speciesDetailHelpers";
import { fetchHistogram } from "../../../utility/speciesDetailHelpers";
import MonthlyChart from "../../UIComponents/MonthlyChart";
import SpeciesDetailCard from "../../UIComponents/SpeciesDetailCard";

interface Props {
  readonly id: number;
  readonly region: MaybeRegion;
}

const noData: HistogramDataPoint[] = [];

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

  return (
    <SpeciesDetailCard text="species_detail.monthly_obs" hide={data.length === 0}>
      <MonthlyChart data={data} />
    </SpeciesDetailCard>
  );
};

export default SpeciesChart;
