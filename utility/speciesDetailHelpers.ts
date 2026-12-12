import { fetchObservationsHistogram } from "../api/observations";
import type { ApiHistogramResponse, ApiObservationsHistogramParams } from "../api/types";
import { withRateLimitRetry } from "./apiRetry";

interface HistogramDataPoint {
  month: number;
  count: number;
}

interface Region {
  latitude: number;
  longitude: number;
}

const createHistogramChartData = ( results: ApiHistogramResponse["results"] ): HistogramDataPoint[] => {
  const countsByMonth = results.month_of_year;
  const months = Array.from( { length: 12 }, ( v, i ) => i + 1 );

  return months.map( i => {
    return { month: i, count: countsByMonth[i] };
  } );
};

const fetchHistogram = async ( id: number, region?: Region ): Promise<HistogramDataPoint[]> => {
  const params: ApiObservationsHistogramParams = {
    date_field: "observed",
    interval: "month_of_year",
    taxon_id: id,
  };

  if ( region ) {
    params.lat = region.latitude;
    params.lng = region.longitude;
    params.radius = 50;
  }

  try {
    const { results } = await withRateLimitRetry( ( ) => fetchObservationsHistogram( params ) );
    return createHistogramChartData( results );
  } catch ( _e ) {
    return [];
  }
};

export {
  fetchHistogram,
};
