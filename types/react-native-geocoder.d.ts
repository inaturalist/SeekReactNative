declare module "react-native-geocoder" {
  export interface GeocodeResult {
    locality?: string;
    subAdminArea?: string;
    adminArea?: string;
    country?: string;
    feature?: string;
    position: {
      lat: number;
      lng: number;
    };
  }

  const Geocoder: {
    // callers pass null coordinates before location permission is granted
    geocodePosition: ( position: { lat: number | null; lng: number | null } ) => Promise<GeocodeResult[]>;
    geocodeAddress: ( address: string ) => Promise<GeocodeResult[]>;
  };

  export default Geocoder;
}
