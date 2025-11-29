const { Client } = require('@googlemaps/google-maps-services-js');

// Initialize Google Maps client
const googleMapsClient = new Client({});
const GOOGLE_MAPS_API_KEY = process.env.GOOGLE_MAPS_API_KEY || 'your_google_maps_api_key';

// Hospital location (Trichy, Tamil Nadu, India)
const HOSPITAL_LOCATION = {
  lat: parseFloat(process.env.HOSPITAL_LAT) || 10.9603,
  lng: parseFloat(process.env.HOSPITAL_LNG) || 78.0816,
  radius: parseInt(process.env.HOSPITAL_RADIUS) || 500 // 500 meters radius
};

// Calculate distance between two coordinates using Haversine formula
const calculateDistance = (lat1, lon1, lat2, lon2) => {
  const R = 6371e3; // Earth's radius in meters
  const φ1 = lat1 * Math.PI / 180;
  const φ2 = lat2 * Math.PI / 180;
  const Δφ = (lat2 - lat1) * Math.PI / 180;
  const Δλ = (lon2 - lon1) * Math.PI / 180;

  const a = Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) *
    Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  const distance = R * c; // Distance in meters
  return distance;
};

// Check if patient is near hospital
const isPatientNearHospital = (patientLat, patientLng) => {
  const distance = calculateDistance(
    HOSPITAL_LOCATION.lat,
    HOSPITAL_LOCATION.lng,
    patientLat,
    patientLng
  );

  return {
    isNear: distance <= HOSPITAL_LOCATION.radius,
    distance: Math.round(distance),
    distanceInKm: (distance / 1000).toFixed(2)
  };
};

// Get estimated travel time using Google Maps Distance Matrix API
const getEstimatedTravelTime = async (patientLat, patientLng) => {
  try {
    if (GOOGLE_MAPS_API_KEY === 'your_google_maps_api_key') {
      // Demo mode - calculate approximate time based on distance
      const distance = calculateDistance(
        HOSPITAL_LOCATION.lat,
        HOSPITAL_LOCATION.lng,
        patientLat,
        patientLng
      );
      const estimatedMinutes = Math.round(distance / 1000 * 3); // Assume 3 min per km
      return {
        distance: Math.round(distance),
        duration: estimatedMinutes * 60, // in seconds
        durationText: `${estimatedMinutes} mins`,
        demo: true
      };
    }

    const response = await googleMapsClient.distancematrix({
      params: {
        origins: [`${patientLat},${patientLng}`],
        destinations: [`${HOSPITAL_LOCATION.lat},${HOSPITAL_LOCATION.lng}`],
        mode: 'driving',
        key: GOOGLE_MAPS_API_KEY
      }
    });

    const result = response.data.rows[0].elements[0];
    
    if (result.status === 'OK') {
      return {
        distance: result.distance.value, // in meters
        distanceText: result.distance.text,
        duration: result.duration.value, // in seconds
        durationText: result.duration.text
      };
    } else {
      throw new Error('Unable to calculate distance');
    }
  } catch (error) {
    console.error('Error calculating travel time:', error.message);
    // Fallback to simple calculation
    const distance = calculateDistance(
      HOSPITAL_LOCATION.lat,
      HOSPITAL_LOCATION.lng,
      patientLat,
      patientLng
    );
    const estimatedMinutes = Math.round(distance / 1000 * 3);
    return {
      distance: Math.round(distance),
      duration: estimatedMinutes * 60,
      durationText: `~${estimatedMinutes} mins`,
      fallback: true
    };
  }
};

// Get reverse geocoding (address from coordinates)
const getAddressFromCoordinates = async (lat, lng) => {
  try {
    if (GOOGLE_MAPS_API_KEY === 'your_google_maps_api_key') {
      return {
        address: `Lat: ${lat.toFixed(4)}, Lng: ${lng.toFixed(4)}`,
        demo: true
      };
    }

    const response = await googleMapsClient.reverseGeocode({
      params: {
        latlng: `${lat},${lng}`,
        key: GOOGLE_MAPS_API_KEY
      }
    });

    if (response.data.results.length > 0) {
      return {
        address: response.data.results[0].formatted_address,
        components: response.data.results[0].address_components
      };
    } else {
      return { address: 'Unknown location' };
    }
  } catch (error) {
    console.error('Error getting address:', error.message);
    return {
      address: `Lat: ${lat.toFixed(4)}, Lng: ${lng.toFixed(4)}`,
      error: true
    };
  }
};

// Store patient location (in-memory for demo, use DB in production)
const patientLocations = new Map();

const updatePatientLocation = (patientId, location) => {
  patientLocations.set(patientId, {
    ...location,
    timestamp: new Date()
  });
  return patientLocations.get(patientId);
};

const getPatientLocation = (patientId) => {
  return patientLocations.get(patientId);
};

const getAllPatientLocations = () => {
  return Array.from(patientLocations.entries()).map(([patientId, location]) => ({
    patientId,
    ...location
  }));
};

module.exports = {
  HOSPITAL_LOCATION,
  calculateDistance,
  isPatientNearHospital,
  getEstimatedTravelTime,
  getAddressFromCoordinates,
  updatePatientLocation,
  getPatientLocation,
  getAllPatientLocations
};
