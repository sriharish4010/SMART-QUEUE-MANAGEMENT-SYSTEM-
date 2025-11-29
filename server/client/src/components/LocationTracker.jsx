import { useState, useEffect, useRef } from 'react';
import api from '../utils/api';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix Leaflet default icon issue
import icon from 'leaflet/dist/images/marker-icon.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';

let DefaultIcon = L.icon({
  iconUrl: icon,
  shadowUrl: iconShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41]
});

L.Marker.prototype.options.icon = DefaultIcon;

// Hospital coordinates (Trichy, Tamil Nadu, India)
const HOSPITAL_LAT = 10.9603;
const HOSPITAL_LNG = 78.0816;

const LocationTracker = ({ appointmentId, doctorId, enabled = true }) => {
  const [location, setLocation] = useState(null);
  const [tracking, setTracking] = useState(false);
  const [error, setError] = useState('');
  const [travelInfo, setTravelInfo] = useState(null);
  const [isNearHospital, setIsNearHospital] = useState(false);
  const watchIdRef = useRef(null);
  const retryCountRef = useRef(0);
  const maxRetries = 3;
  const mapRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const patientMarkerRef = useRef(null);
  const hospitalMarkerRef = useRef(null);
  const routePolylineRef = useRef(null);

  useEffect(() => {
    if (enabled && appointmentId) {
      startTracking();
    }

    return () => {
      stopTracking();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, appointmentId]);

  // Initialize map when location is available
  useEffect(() => {
    if (location && mapRef.current && !mapInstanceRef.current && window.L) {
      initializeMap();
    }
    
    if (location && mapInstanceRef.current) {
      updateMapMarkers();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location]);

  const initializeMap = () => {
    if (!window.L || !mapRef.current || mapInstanceRef.current) return;

    // Create map centered between patient and hospital
    const mapCenter = [
      (location.latitude + HOSPITAL_LAT) / 2,
      (location.longitude + HOSPITAL_LNG) / 2
    ];

    // Initialize Leaflet map
    mapInstanceRef.current = L.map(mapRef.current, {
      center: mapCenter,
      zoom: 13,
      zoomControl: true,
      scrollWheelZoom: true, // Enable scroll wheel zoom
      smoothWheelZoom: true, // Smooth zoom animation
      smoothSensitivity: 1, // Zoom sensitivity
      doubleClickZoom: true, // Enable double-click zoom
      touchZoom: true, // Enable touch zoom (mobile)
      boxZoom: true, // Enable box zoom (shift+drag)
      keyboard: true, // Enable keyboard navigation
      dragging: true, // Enable map dragging
      zoomSnap: 0.5, // Zoom in half steps for smoother zoom
      zoomDelta: 0.5, // Zoom delta for buttons
      wheelPxPerZoomLevel: 60 // Pixels per zoom level (lower = smoother)
    });

    // Add OpenStreetMap tiles
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19
    }).addTo(mapInstanceRef.current);

    // Custom hospital icon (red)
    const hospitalIcon = window.L.divIcon({
      className: 'custom-hospital-marker',
      html: `
        <div style="
          position: relative;
          width: 40px;
          height: 40px;
          background: #dc2626;
          border: 3px solid white;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 20px;
          box-shadow: 0 2px 8px rgba(0,0,0,0.3);
        ">🏥</div>
      `,
      iconSize: [40, 40],
      iconAnchor: [20, 40]
    });

    // Custom patient icon (blue)
    const patientIcon = window.L.divIcon({
      className: 'custom-patient-marker',
      html: `
        <div style="
          position: relative;
          width: 40px;
          height: 40px;
          background: #2563eb;
          border: 3px solid white;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 20px;
          box-shadow: 0 2px 8px rgba(0,0,0,0.3);
          animation: bounce 1s infinite;
        ">📍</div>
        <style>
          @keyframes bounce {
            0%, 100% { transform: translateY(0); }
            50% { transform: translateY(-10px); }
          }
        </style>
      `,
      iconSize: [40, 40],
      iconAnchor: [20, 40]
    });

    // Add hospital marker
    hospitalMarkerRef.current = L.marker([HOSPITAL_LAT, HOSPITAL_LNG], {
      icon: hospitalIcon,
      title: 'Hospital'
    }).addTo(mapInstanceRef.current);

    // Add hospital popup
    hospitalMarkerRef.current.bindPopup(`
      <div style="padding: 8px; min-width: 200px;">
        <h3 style="margin: 0 0 8px 0; color: #dc2626; font-weight: bold;">🏥 Hospital</h3>
        <p style="margin: 0; color: #374151;">Smart Queue Management Hospital</p>
        <p style="margin: 4px 0 0 0; font-size: 12px; color: #6b7280;">Chennai, Tamil Nadu</p>
        <p style="margin: 4px 0 0 0; font-size: 11px; color: #9ca3af;">
          ${HOSPITAL_LAT.toFixed(6)}, ${HOSPITAL_LNG.toFixed(6)}
        </p>
      </div>
    `);

    // Add patient marker
    patientMarkerRef.current = L.marker([location.latitude, location.longitude], {
      icon: patientIcon,
      title: 'Your Location'
    }).addTo(mapInstanceRef.current);

    // Add patient popup
    patientMarkerRef.current.bindPopup(`
      <div style="padding: 8px; min-width: 200px;">
        <h3 style="margin: 0 0 8px 0; color: #2563eb; font-weight: bold;">📍 Your Location</h3>
        <p style="margin: 0; color: #374151;">Real-time tracking active</p>
        <p style="margin: 4px 0 0 0; font-size: 11px; color: #6b7280;">
          Lat: ${location.latitude.toFixed(6)}<br/>
          Lng: ${location.longitude.toFixed(6)}
        </p>
      </div>
    `);

    // Draw route line
    drawRoute();

    // Fit map to show both markers
    const bounds = window.L.latLngBounds([
      [HOSPITAL_LAT, HOSPITAL_LNG],
      [location.latitude, location.longitude]
    ]);
    mapInstanceRef.current.fitBounds(bounds, { padding: [50, 50] });
  };

  const updateMapMarkers = () => {
    if (!patientMarkerRef.current || !location) return;

    // Update patient marker position with smooth animation
    patientMarkerRef.current.setLatLng([location.latitude, location.longitude]);

    // Update popup content
    patientMarkerRef.current.setPopupContent(`
      <div style="padding: 8px; min-width: 200px;">
        <h3 style="margin: 0 0 8px 0; color: #2563eb; font-weight: bold;">📍 Your Location</h3>
        <p style="margin: 0; color: #374151;">Real-time tracking active</p>
        <p style="margin: 4px 0 0 0; font-size: 11px; color: #6b7280;">
          Lat: ${location.latitude.toFixed(6)}<br/>
          Lng: ${location.longitude.toFixed(6)}<br/>
          Updated: ${new Date().toLocaleTimeString()}
        </p>
      </div>
    `);

    // Redraw route
    drawRoute();

    // Optionally recenter map
    if (mapInstanceRef.current) {
      const bounds = window.L.latLngBounds([
        [HOSPITAL_LAT, HOSPITAL_LNG],
        [location.latitude, location.longitude]
      ]);
      mapInstanceRef.current.fitBounds(bounds, { padding: [50, 50] });
    }
  };

  const drawRoute = () => {
    if (!mapInstanceRef.current || !location || !window.L) return;

    // Remove old route if exists
    if (routePolylineRef.current) {
      mapInstanceRef.current.removeLayer(routePolylineRef.current);
    }

    // Draw new route line
    const routePath = [
      [location.latitude, location.longitude],
      [HOSPITAL_LAT, HOSPITAL_LNG]
    ];

    routePolylineRef.current = window.L.polyline(routePath, {
      color: '#3b82f6',
      weight: 4,
      opacity: 0.8,
      smoothFactor: 1
    }).addTo(mapInstanceRef.current);

    // Add arrow decorator (visual direction indicator)
    const midPoint = [
      (location.latitude + HOSPITAL_LAT) / 2,
      (location.longitude + HOSPITAL_LNG) / 2
    ];
    
    L.marker(midPoint, {
      icon: window.L.divIcon({
        className: 'route-arrow',
        html: '<div style="font-size: 20px; transform: rotate(0deg);">➜</div>',
        iconSize: [20, 20]
      })
    }).addTo(mapInstanceRef.current);
  };

  const startTracking = () => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by your browser');
      return;
    }

    setTracking(true);
    setError('');
    retryCountRef.current = 0;

    // Get initial position with improved options
    getInitialPosition();

    // Watch position for continuous updates
    startWatchingPosition();
  };

  const getInitialPosition = () => {
    navigator.geolocation.getCurrentPosition(
      (position) => {
        handleLocationUpdate(position);
        retryCountRef.current = 0; // Reset retry count on success
      },
      (err) => {
        console.error('Location tracking error:', err);
        handleGeolocationError(err);
      },
      {
        enableHighAccuracy: true,
        timeout: 30000, // Increased timeout to 30 seconds
        maximumAge: 60000 // Accept cached location up to 60 seconds old
      }
    );
  };

  const startWatchingPosition = () => {
    watchIdRef.current = navigator.geolocation.watchPosition(
      (position) => {
        handleLocationUpdate(position);
        setError(''); // Clear any previous errors
        retryCountRef.current = 0;
      },
      (err) => {
        console.error('Location tracking error:', err);
        handleGeolocationError(err);
      },
      {
        enableHighAccuracy: false, // Use false for better battery and faster response
        timeout: 30000, // 30 seconds timeout
        maximumAge: 60000 // Update when data is older than 60 seconds
      }
    );
  };

  const handleGeolocationError = (err) => {
    let errorMessage = '';
    
    switch(err.code) {
      case 1: // PERMISSION_DENIED
        errorMessage = '📍 Location permission denied. Please enable location access in your browser settings.';
        setTracking(false);
        break;
      case 2: // POSITION_UNAVAILABLE
        errorMessage = '📡 Unable to determine your location. Please check your GPS/network connection.';
        if (retryCountRef.current < maxRetries) {
          retryCountRef.current++;
          setTimeout(() => getInitialPosition(), 5000); // Retry after 5 seconds
          errorMessage += ` Retrying... (${retryCountRef.current}/${maxRetries})`;
        } else {
          setTracking(false);
        }
        break;
      case 3: // TIMEOUT
        errorMessage = '⏱️ Location request timed out. Using lower accuracy mode for better performance.';
        if (retryCountRef.current < maxRetries) {
          retryCountRef.current++;
          // Try again with lower accuracy for faster response
          setTimeout(() => {
            navigator.geolocation.getCurrentPosition(
              (position) => {
                handleLocationUpdate(position);
                retryCountRef.current = 0;
                setError('');
              },
              (err) => {
                console.error('Retry failed:', err);
                if (retryCountRef.current >= maxRetries) {
                  setError('Unable to get location after multiple attempts. Please check your GPS settings.');
                  setTracking(false);
                }
              },
              {
                enableHighAccuracy: false, // Use network location for faster response
                timeout: 20000,
                maximumAge: 120000
              }
            );
          }, 3000);
          errorMessage += ` Retrying with network location... (${retryCountRef.current}/${maxRetries})`;
        } else {
          errorMessage = '⏱️ Unable to get location. Please check your GPS is enabled and try again.';
          setTracking(false);
        }
        break;
      default:
        errorMessage = 'An unknown error occurred while getting your location.';
        setTracking(false);
    }
    
    setError(errorMessage);
  };

  const stopTracking = () => {
    if (watchIdRef.current) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
    }
    setTracking(false);
  };

  const handleLocationUpdate = async (position) => {
    const { latitude, longitude } = position.coords;
    
    setLocation({
      latitude,
      longitude,
      accuracy: position.coords.accuracy,
      timestamp: new Date(position.timestamp)
    });

    try {
      // Send location to server
      const response = await api.post('/location/update-location', {
        appointmentId,
        latitude,
        longitude,
        doctorId
      });

      if (response.data.proximity) {
        setIsNearHospital(response.data.proximity.isNear);
        setTravelInfo({
          distance: response.data.proximity.distance,
          distanceInKm: response.data.proximity.distanceInKm,
          duration: response.data.travelTime?.durationText || 'Calculating...'
        });
      }
    } catch (error) {
      console.error('Error updating location:', error);
    }
  };

  const getTravelTime = async () => {
    if (!location) return;

    try {
      const response = await api.post('/location/travel-time', {
        latitude: location.latitude,
        longitude: location.longitude
      });

      setTravelInfo({
        distance: response.data.travelTime.distance,
        duration: response.data.travelTime.durationText,
        currentAddress: response.data.currentAddress
      });
    } catch (error) {
      console.error('Error getting travel time:', error);
    }
  };

  const manualLocationUpdate = () => {
    setError('');
    retryCountRef.current = 0;
    
    // Try to get location with low accuracy first (faster)
    navigator.geolocation.getCurrentPosition(
      (position) => {
        handleLocationUpdate(position);
        setError('');
      },
      () => {
        setError('Unable to get location. Please ensure GPS is enabled and location permission is granted.');
      },
      {
        enableHighAccuracy: false,
        timeout: 15000,
        maximumAge: 120000
      }
    );
  };

  if (!enabled) return null;

  return (
    <div className="bg-white rounded-lg shadow-md p-6 mb-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-bold text-gray-800 flex items-center space-x-2">
          <span>📍</span>
          <span>Live Location Tracking</span>
        </h3>
        <button
          onClick={tracking ? stopTracking : startTracking}
          className={`px-4 py-2 rounded-lg font-medium transition-colors ${
            tracking
              ? 'bg-red-100 text-red-700 hover:bg-red-200'
              : 'bg-green-100 text-green-700 hover:bg-green-200'
          }`}
        >
          {tracking ? '⏸️ Pause' : '▶️ Start'} Tracking
        </button>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium mb-1">Location Error</p>
              <p className="text-sm">{error}</p>
            </div>
            <button
              onClick={manualLocationUpdate}
              className="ml-4 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors text-sm font-medium"
            >
              Retry Now
            </button>
          </div>
          <div className="mt-3 text-xs text-red-600 bg-red-100 p-2 rounded">
            <p className="font-medium mb-1">💡 Troubleshooting Tips:</p>
            <ul className="list-disc list-inside space-y-1">
              <li>Make sure GPS/Location is enabled on your device</li>
              <li>Grant location permission when prompted by browser</li>
              <li>Try refreshing the page if problem persists</li>
              <li>Move to an area with better GPS signal (near a window)</li>
            </ul>
          </div>
        </div>
      )}

      {tracking && (
        <div className="space-y-4">
          {/* Status Indicator */}
          <div className={`flex items-center space-x-3 p-4 rounded-lg ${
            isNearHospital ? 'bg-green-50 border border-green-200' : 'bg-blue-50 border border-blue-200'
          }`}>
            <div className={`w-3 h-3 rounded-full animate-pulse ${
              isNearHospital ? 'bg-green-500' : 'bg-blue-500'
            }`}></div>
            <div className="flex-1">
              <p className={`font-medium ${isNearHospital ? 'text-green-800' : 'text-blue-800'}`}>
                {isNearHospital ? '🏥 You\'re near the hospital!' : '🚗 Tracking your journey'}
              </p>
              {location && (
                <p className="text-sm text-gray-600 mt-1">
                  Accuracy: ±{Math.round(location.accuracy)}m • Updated: {location.timestamp.toLocaleTimeString()}
                </p>
              )}
            </div>
            <button
              onClick={manualLocationUpdate}
              className="px-3 py-1 bg-white border border-gray-300 rounded-lg text-sm hover:bg-gray-50 transition-colors"
              title="Refresh location manually"
            >
              🔄
            </button>
          </div>

          {/* Travel Information */}
          {travelInfo && (
            <div className="grid md:grid-cols-2 gap-4">
              <div className="bg-gradient-to-r from-purple-50 to-pink-50 p-4 rounded-lg border border-purple-200">
                <p className="text-purple-600 text-sm font-medium mb-1">Distance to Hospital</p>
                <p className="text-2xl font-bold text-purple-800">
                  {travelInfo.distanceInKm ? `${travelInfo.distanceInKm} km` : `${Math.round(travelInfo.distance)}m`}
                </p>
              </div>
              <div className="bg-gradient-to-r from-orange-50 to-yellow-50 p-4 rounded-lg border border-orange-200">
                <p className="text-orange-600 text-sm font-medium mb-1">Estimated Travel Time</p>
                <p className="text-2xl font-bold text-orange-800">{travelInfo.duration}</p>
              </div>
            </div>
          )}

          {/* Google Maps View */}
          {location && (
            <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
              <div className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-4 py-3">
                <h4 className="font-semibold flex items-center space-x-2">
                  <span>🗺️</span>
                  <span>Live Route Map</span>
                </h4>
                <p className="text-xs text-blue-100 mt-1">
                  Blue marker: Your location • Red marker: Hospital • Scroll to zoom
                </p>
              </div>
              <div 
                ref={mapRef}
                className="w-full h-96 relative"
                style={{ minHeight: '400px' }}
                title="Use mouse wheel to zoom, click and drag to pan"
              >
                {/* Scroll indicator tooltip */}
                <div className="absolute top-4 left-4 bg-white/90 backdrop-blur-sm px-3 py-2 rounded-lg shadow-lg z-[1000] text-xs text-gray-700 pointer-events-none">
                  <div className="flex items-center space-x-2">
                    <span className="text-lg">🖱️</span>
                    <div>
                      <p className="font-medium">Interactive Map</p>
                      <p className="text-gray-500">Scroll to zoom • Drag to pan</p>
                    </div>
                  </div>
                </div>
              </div>
              <div className="bg-gray-50 px-4 py-3 border-t border-gray-200">
                <div className="flex items-center justify-between text-sm flex-wrap gap-2">
                  <div className="flex items-center space-x-4">
                    <div className="flex items-center space-x-2">
                      <div className="w-3 h-3 bg-blue-500 rounded-full"></div>
                      <span className="text-gray-600">You</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                      <span className="text-gray-600">Hospital</span>
                    </div>
                    <div className="text-gray-400 text-xs hidden md:block">
                      • Use scroll wheel to zoom in/out
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      if (mapInstanceRef.current && location && window.L) {
                        const bounds = window.L.latLngBounds([
                          [HOSPITAL_LAT, HOSPITAL_LNG],
                          [location.latitude, location.longitude]
                        ]);
                        mapInstanceRef.current.fitBounds(bounds, { padding: [50, 50] });
                      }
                    }}
                    className="text-blue-600 hover:text-blue-700 font-medium flex items-center space-x-1"
                  >
                    <span>🎯</span>
                    <span>Recenter Map</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Location Coordinates */}
          {location && (
            <div className="bg-gray-50 p-4 rounded-lg">
              <p className="text-gray-600 text-sm mb-2">Your Current Location:</p>
              <div className="font-mono text-xs text-gray-700 space-y-1">
                <p>Latitude: {location.latitude.toFixed(6)}</p>
                <p>Longitude: {location.longitude.toFixed(6)}</p>
              </div>
              <button
                onClick={getTravelTime}
                className="mt-3 text-blue-600 hover:text-blue-700 text-sm font-medium"
              >
                🔄 Refresh Travel Time
              </button>
            </div>
          )}

          {/* Info Message */}
          <div className="bg-blue-50 border-l-4 border-blue-400 p-4">
            <div className="flex">
              <div className="flex-shrink-0">
                <svg className="h-5 w-5 text-blue-400" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7-4a1 1 0 11-2 0 1 1 0 012 0zM9 9a1 1 0 000 2v3a1 1 0 001 1h1a1 1 0 100-2v-3a1 1 0 00-1-1H9z" clipRule="evenodd" />
                </svg>
              </div>
              <div className="ml-3">
                <p className="text-sm text-blue-700">
                  Your location is being shared with your doctor. You'll receive notifications when you're near the hospital.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {!tracking && !error && (
        <div className="text-center py-8 text-gray-500">
          <p className="text-4xl mb-3">📍</p>
          <p className="mb-2">Location tracking is paused</p>
          <p className="text-sm">Click "Start Tracking" to share your location with the doctor</p>
        </div>
      )}
    </div>
  );
};

export default LocationTracker;
