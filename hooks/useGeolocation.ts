
import { useState, useEffect } from 'react';
import { Location } from '../types';

interface GeolocationState {
  loading: boolean;
  error: GeolocationPositionError | Error | null;
  data: Location | null;
}

export const useGeolocation = (options?: PositionOptions) => {
  const [state, setState] = useState<GeolocationState>({
    loading: true,
    error: null,
    data: null,
  });

  useEffect(() => {
    if (!navigator.geolocation) {
      setState(prevState => ({
        ...prevState,
        loading: false,
        error: new Error('Geolocation is not supported by your browser.'),
      }));
      return;
    }

    const onSuccess = (position: GeolocationPosition) => {
      setState({
        loading: false,
        error: null,
        data: {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        },
      });
    };

    const onError = (error: GeolocationPositionError) => {
      setState({
        loading: false,
        error,
        data: null,
      });
    };

    navigator.geolocation.getCurrentPosition(onSuccess, onError, options);
    
  }, [options]);

  return state;
};
