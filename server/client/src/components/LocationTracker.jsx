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

// Google Maps-like route styling
const ROUTE_STYLES = {
  main: {
    color: '#4285f4', // Google blue
    weight: 6,
    opacity: 0.9,
    lineCap: 'round',
    lineJoin: 'round'
  },
  alternative: {
    color: '#9aa0a6', // Google gray
    weight: 5,
    opacity: 0.8,
    lineCap: 'round',
    lineJoin: 'round',
    dashArray: '5, 3'
  },
  selected: {
    color: '#ea4335', // Google red
    weight: 6,
    opacity: 0.9,
    lineCap: 'round',
    lineJoin: 'round'
  }
};

const LocationTracker = ({ appointmentId, doctorId, enabled = true }) => {
  const [location, setLocation] = useState(null);
  const [tracking, setTracking] = useState(false);
  const [error, setError] = useState('');
  const [travelInfo, setTravelInfo] = useState(null);
  const [isNearHospital, setIsNearHospital] = useState(false);
  const [routeOptions, setRouteOptions] = useState([]);
  const [selectedRoute, setSelectedRoute] = useState(0);
  const [showRouteOptions, setShowRouteOptions] = useState(false);
  const [routesDrawn, setRoutesDrawn] = useState(false);
  const [directions, setDirections] = useState([]);
  const [currentStep, setCurrentStep] = useState(0);
  const [showDirections, setShowDirections] = useState(false);
  const watchIdRef = useRef(null);
  const retryCountRef = useRef(0);
  const maxRetries = 3;
  const mapRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const patientMarkerRef = useRef(null);
  const hospitalMarkerRef = useRef(null);
  const routePolylineRef = useRef(null);
  const alternativeRoutesRef = useRef([]);

  useEffect(() => {
    if (enabled && appointmentId) {
      startTracking();
    }

    return () => {
      stopTracking();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, appointmentId]);

  // Watch for selectedRoute changes and redraw routes
  useEffect(() => {
    if (routeOptions.length > 0 && mapInstanceRef.current && location) {
      console.log(`🔄 Selected route changed to ${selectedRoute}, redrawing routes...`);
      setRoutesDrawn(false);
      setTimeout(() => drawRoute(), 50);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedRoute]);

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

    // Initialize Leaflet map with Google Maps-like settings
    mapInstanceRef.current = L.map(mapRef.current, {
      center: mapCenter,
      zoom: 13,
      zoomControl: false, // We'll add custom controls
      scrollWheelZoom: true,
      smoothWheelZoom: true,
      smoothSensitivity: 1,
      doubleClickZoom: true,
      touchZoom: true,
      boxZoom: true,
      keyboard: true,
      dragging: true,
      zoomSnap: 0.25, // Smoother zoom steps
      zoomDelta: 0.25,
      wheelPxPerZoomLevel: 120, // More precise zoom
      fadeAnimation: true,
      zoomAnimation: true,
      markerZoomAnimation: true
    });

    // Add custom zoom control in bottom-right (Google Maps style)
    L.control.zoom({
      position: 'bottomright'
    }).addTo(mapInstanceRef.current);

    // Add scale control
    L.control.scale({
      position: 'bottomleft',
      metric: true,
      imperial: false
    }).addTo(mapInstanceRef.current);

    // Add base map layer (Google Maps-like)
    const streetLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap contributors',
      maxZoom: 19,
      className: 'map-tiles'
    }).addTo(mapInstanceRef.current);

    // Add satellite layer (pure satellite view)
    const satelliteLayer = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
      attribution: '© Esri World Imagery',
      maxZoom: 19
    });

    // Google-like hybrid with detailed labels and landmarks
    const googleSatellite = L.tileLayer('https://mt1.google.com/vt/lyrs=s&x={x}&y={y}&z={z}', {
      attribution: '© Google Satellite',
      maxZoom: 20
    });

    const googleLabels = L.tileLayer('https://mt1.google.com/vt/lyrs=h&x={x}&y={y}&z={z}', {
      attribution: '© Google Labels',
      maxZoom: 20,
      opacity: 0.9 // Increased opacity for better label visibility
    });

    const googleHybrid = L.layerGroup([googleSatellite, googleLabels]);

    // Add layer control with multiple options
    const baseLayers = {
      '🗺️ Map': streetLayer,
      '🛰️ Satellite': satelliteLayer,
      '🌍 Hybrid': googleHybrid
    };
    
    L.control.layers(baseLayers, null, {
      position: 'topright',
      collapsed: false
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

    // Route will be drawn by initializeMap

    // Optionally recenter map
    if (mapInstanceRef.current) {
      const bounds = window.L.latLngBounds([
        [HOSPITAL_LAT, HOSPITAL_LNG],
        [location.latitude, location.longitude]
      ]);
      mapInstanceRef.current.fitBounds(bounds, { padding: [50, 50] });
    }
  };

  const drawRoute = async () => {
    if (!mapInstanceRef.current || !location || !window.L || routesDrawn) return;

    // Remove existing routes
    if (routePolylineRef.current) {
      mapInstanceRef.current.removeLayer(routePolylineRef.current);
    }
    alternativeRoutesRef.current.forEach(route => {
      if (route.polyline) mapInstanceRef.current.removeLayer(route.polyline);
      if (route.outline) mapInstanceRef.current.removeLayer(route.outline);
    });
    alternativeRoutesRef.current = [];

    try {
      // Get multiple route options
      const routes = await getRouteOptions(location.latitude, location.longitude, HOSPITAL_LAT, HOSPITAL_LNG);
      setRouteOptions(routes);
      setRoutesDrawn(true);
      
      // Draw all route options
      routes.forEach((route, index) => {
        const isSelected = index === selectedRoute;
        console.log(`🎨 Drawing route ${index + 1}: ${route.name} with ${route.coordinates.length} points`);
        
        // Validate coordinates
        const validCoords = route.coordinates.filter(coord => 
          Array.isArray(coord) && coord.length === 2 && 
          typeof coord[0] === 'number' && typeof coord[1] === 'number' &&
          !isNaN(coord[0]) && !isNaN(coord[1])
        );
        
        if (validCoords.length < 2) {
          console.error(`❌ Invalid coordinates for route ${index + 1}:`, route.coordinates.slice(0, 5));
          return;
        }
        
        console.log(`✅ Route ${index + 1} has ${validCoords.length} valid coordinates`);
        
        // Use Google Maps-like styling - make sure all routes are visible
        let style;
        if (isSelected) {
          style = ROUTE_STYLES.selected;
        } else if (index === 0) {
          // Main route when not selected should be blue but slightly dimmed
          style = { ...ROUTE_STYLES.main, opacity: 0.7 };
        } else {
          // Alternative routes should be clearly visible
          style = ROUTE_STYLES.alternative;
        }
        
        console.log(`🎨 Route ${index + 1} style:`, style, `Selected: ${isSelected}`);
        
        const routePolyline = window.L.polyline(validCoords, {
          ...style,
          smoothFactor: 0.5,
          interactive: true,
          bubblingMouseEvents: false,
          pane: 'overlayPane' // Ensure routes are drawn above map tiles
        }).addTo(mapInstanceRef.current);
        
        // Bring route to front for visibility
        routePolyline.bringToFront();
        
        // Add route outline for better visibility (make alternative routes more prominent)
        const outlineOpacity = isSelected ? 0.9 : 0.7;
        const routeOutline = window.L.polyline(validCoords, {
          color: '#ffffff',
          weight: style.weight + 3,
          opacity: outlineOpacity,
          smoothFactor: 0.5,
          interactive: false
        }).addTo(mapInstanceRef.current);
        
        // Move outline to back
        routeOutline.bringToBack();
        
        // Add click handler to select route
        routePolyline.on('click', () => {
          console.log(`🎯 Route ${index + 1} clicked, switching to route ${index}`);
          setSelectedRoute(index);
          setRoutesDrawn(false); // Allow redraw
          setTimeout(() => drawRoute(), 100); // Force redraw with delay
        });
        
        // Add Google Maps-like popup with route info
        routePolyline.bindPopup(`
          <div style="padding: 12px; min-width: 280px; font-family: 'Google Sans', Roboto, Arial, sans-serif;">
            <div style="display: flex; align-items: center; margin-bottom: 12px;">
              <div style="width: 4px; height: 24px; background: ${style.color}; margin-right: 8px; border-radius: 2px;"></div>
              <h4 style="margin: 0; color: #202124; font-weight: 500; font-size: 16px;">
                ${route.name || `Route ${index + 1}`}
              </h4>
            </div>
            <div style="display: flex; justify-content: space-between; margin-bottom: 8px;">
              <div style="text-align: center;">
                <div style="font-size: 20px; font-weight: 500; color: #202124;">${route.distance}</div>
                <div style="font-size: 12px; color: #5f6368;">distance</div>
              </div>
              <div style="text-align: center;">
                <div style="font-size: 20px; font-weight: 500; color: #202124;">${route.duration}</div>
                <div style="font-size: 12px; color: #5f6368;">duration</div>
              </div>
              <div style="text-align: center;">
                <div style="font-size: 12px; font-weight: 500; color: #202124;">${route.type || 'Mixed'}</div>
                <div style="font-size: 10px; color: #5f6368;">route type</div>
              </div>
            </div>
            ${isSelected ? 
              `<button onclick="window.showDirections(${index})" style="
                width: 100%; padding: 8px; background: #1a73e8; color: white; border: none; 
                border-radius: 4px; font-size: 14px; cursor: pointer; margin-top: 8px;
              ">🧭 Turn-by-turn directions</button>` : 
              `<p style="margin: 8px 0 0 0; font-size: 12px; color: #5f6368; text-align: center;">Click to select this route</p>`
            }
          </div>
        `);
        
        if (index === selectedRoute) {
          routePolylineRef.current = routePolyline;
          
          // Add Google Maps-like direction indicators
          if (validCoords.length > 3) {
            const arrowPositions = [];
            const step = Math.max(1, Math.floor(validCoords.length / 5)); // Show 5 arrows max
            
            for (let i = step; i < validCoords.length - step; i += step) {
              arrowPositions.push(i);
            }
            
            arrowPositions.forEach((index, arrowIndex) => {
              const point = validCoords[index];
              const nextPoint = validCoords[Math.min(index + step, validCoords.length - 1)];
              
              // Calculate direction
              const bearing = calculateBearing(point[0], point[1], nextPoint[0], nextPoint[1]);
              const arrowIcon = getDirectionArrow(bearing, style.color);
              
              window.L.marker(point, {
                icon: window.L.divIcon({
                  className: 'route-direction-arrow',
                  html: arrowIcon,
                  iconSize: [16, 16],
                  iconAnchor: [8, 8]
                }),
                zIndexOffset: 1000 + arrowIndex
              }).addTo(mapInstanceRef.current);
            });
          }
          
          // Generate turn-by-turn directions if available
          if (route.steps) {
            setDirections(route.steps);
          } else {
            generateBasicDirections(validCoords);
          }
          
        } else {
          alternativeRoutesRef.current.push({ 
            polyline: routePolyline, 
            outline: routeOutline,
            data: route 
          });
        }
      });
      
    } catch (error) {
      console.error('Route calculation failed, using direct line:', error);
      // Fallback to direct line
      const routeCoordinates = [
        [location.latitude, location.longitude],
        [HOSPITAL_LAT, HOSPITAL_LNG]
      ];
      
      routePolylineRef.current = window.L.polyline(routeCoordinates, {
        color: '#3b82f6',
        weight: 4,
        opacity: 0.8,
        smoothFactor: 1
      }).addTo(mapInstanceRef.current);
      
      setRouteOptions([{
        name: 'Direct Route',
        distance: `${calculateDistance(location.latitude, location.longitude, HOSPITAL_LAT, HOSPITAL_LNG).toFixed(1)} km`,
        duration: 'Calculating...',
        coordinates: routeCoordinates,
        type: 'Direct'
      }]);
    }
  };

  // Helper function to calculate bearing between two points
  const calculateBearing = (lat1, lng1, lat2, lng2) => {
    const dLng = (lng2 - lng1) * Math.PI / 180;
    const lat1Rad = lat1 * Math.PI / 180;
    const lat2Rad = lat2 * Math.PI / 180;
    
    const y = Math.sin(dLng) * Math.cos(lat2Rad);
    const x = Math.cos(lat1Rad) * Math.sin(lat2Rad) - Math.sin(lat1Rad) * Math.cos(lat2Rad) * Math.cos(dLng);
    
    return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360;
  };
  
  // Get direction arrow based on bearing
  const getDirectionArrow = (bearing, color) => {
    const rotation = bearing - 90; // Adjust for arrow pointing right by default
    return `
      <div style="
        width: 16px; height: 16px; display: flex; align-items: center; justify-content: center;
        transform: rotate(${rotation}deg); font-size: 12px; color: ${color};
        text-shadow: 0 0 2px rgba(255,255,255,0.8);
      ">▶</div>
    `;
  };
  
  // Generate basic turn-by-turn directions
  const generateBasicDirections = (coordinates) => {
    if (coordinates.length < 3) return;
    
    const steps = [];
    steps.push({ instruction: '🏁 Start your journey', distance: '0 m' });
    
    for (let i = 1; i < coordinates.length - 1; i += Math.max(1, Math.floor(coordinates.length / 8))) {
      const bearing = calculateBearing(
        coordinates[i-1][0], coordinates[i-1][1],
        coordinates[i][0], coordinates[i][1]
      );
      
      let direction = '🔄 Continue';
      if (bearing < 45 || bearing > 315) direction = '⬆️ Head north';
      else if (bearing < 135) direction = '➡️ Head east';
      else if (bearing < 225) direction = '⬇️ Head south';
      else direction = '⬅️ Head west';
      
      const dist = calculateDistance(
        coordinates[i-1][0], coordinates[i-1][1],
        coordinates[i][0], coordinates[i][1]
      ) * 1000;
      
      steps.push({
        instruction: direction,
        distance: dist > 1000 ? `${(dist/1000).toFixed(1)} km` : `${Math.round(dist)} m`
      });
    }
    
    steps.push({ instruction: '🏁 Arrive at hospital', distance: '0 m' });
    setDirections(steps);
  };
  
  // Global function for turn-by-turn directions button
  window.showDirections = (routeIndex) => {
    setSelectedRoute(routeIndex);
    setShowDirections(true);
  };

  const getRouteOptions = async (fromLat, fromLng, toLat, toLng) => {
    try {
      console.log(`🗺️ Fetching routes from ${fromLat.toFixed(4)},${fromLng.toFixed(4)} to ${toLat.toFixed(4)},${toLng.toFixed(4)}`);
      
      // Use our backend routing service
      const response = await api.post('/routing/get-routes', {
        fromLat,
        fromLng,
        toLat,
        toLng
      });
      
      if (response.data && response.data.routes && response.data.routes.length > 0) {
        console.log(`✅ Received ${response.data.routes.length} routes from backend:`);
        response.data.routes.forEach((route, i) => {
          console.log(`  Route ${i + 1}: ${route.name} - ${route.distance}, ${route.duration}, ${route.coordinates.length} points`);
        });
        return response.data.routes;
      } else {
        console.log('⚠️ No routes in backend response');
      }
      
    } catch (error) {
      console.error('❌ Backend routing failed:', error);
      if (error.response) {
        console.error('Response status:', error.response.status);
        console.error('Response data:', error.response.data);
      }
    }
    
    // Ultimate fallback
    const baseDistance = calculateDistance(fromLat, fromLng, toLat, toLng);
    console.log(`⚠️ Using fallback direct route (${baseDistance.toFixed(1)} km)`);
    
    return [{
      name: '📍 Direct Route',
      distance: `${baseDistance.toFixed(1)} km`,
      duration: `${Math.ceil(baseDistance * 2)} min`,
      coordinates: [[fromLat, fromLng], [toLat, toLng]],
      type: 'Direct'
    }];
  };


  

  
  const calculateDistance = (lat1, lng1, lat2, lng2) => {
    const R = 6371; // Earth's radius in km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2 - lng1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLng/2) * Math.sin(dLng/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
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

          {/* Enhanced Travel Information */}
          {travelInfo && (
            <div className="space-y-4">
              <div className="grid md:grid-cols-3 gap-4">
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
                <div className="bg-gradient-to-r from-green-50 to-emerald-50 p-4 rounded-lg border border-green-200">
                  <p className="text-green-600 text-sm font-medium mb-1">Selected Route</p>
                  <p className="text-lg font-bold text-green-800">
                    {routeOptions[selectedRoute]?.name?.replace(/🚗|📍|🌳/g, '').trim() || 'Direct'}
                  </p>
                </div>
              </div>

              {/* Turn-by-turn directions simulation */}
              {routeOptions.length > 0 && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <h5 className="text-blue-800 font-medium mb-2 flex items-center space-x-2">
                    <span>🧭</span>
                    <span>Navigation Instructions</span>
                  </h5>
                  <div className="space-y-2 text-sm">
                    <div className="flex items-center space-x-3">
                      <div className="w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center text-white text-xs font-bold">1</div>
                      <p className="text-gray-700">Head towards the hospital via {routeOptions[selectedRoute]?.type || 'main roads'}</p>
                    </div>
                    <div className="flex items-center space-x-3">
                      <div className="w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center text-white text-xs font-bold">2</div>
                      <p className="text-gray-700">Follow {routeOptions[selectedRoute]?.name?.replace(/🚗|📍|🌳/g, '').trim() || 'the selected route'}</p>
                    </div>
                    <div className="flex items-center space-x-3">
                      <div className="w-6 h-6 bg-green-500 rounded-full flex items-center justify-center text-white text-xs font-bold">🏥</div>
                      <p className="text-gray-700">Arrive at Smart Queue Management Hospital</p>
                    </div>
                  </div>
                  <div className="mt-3 text-xs text-blue-600 bg-blue-100 p-2 rounded">
                    💡 Real navigation with turn-by-turn directions available via Google Maps integration
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Google Maps View */}
          {location && (
            <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
              <div className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-4 py-3">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="font-semibold flex items-center space-x-2">
                      <span>🗺️</span>
                      <span>Live Route Map</span>
                    </h4>
                    <p className="text-xs text-blue-100 mt-1">
                      Blue marker: Your location • Red marker: Hospital • Click routes to switch
                    </p>
                  </div>
                  <button
                    onClick={() => setShowRouteOptions(!showRouteOptions)}
                    className="bg-white/20 hover:bg-white/30 px-3 py-1 rounded-lg text-sm font-medium transition-colors"
                  >
                    🛣️ Routes ({routeOptions.length})
                  </button>
                </div>
              </div>

              {/* Route Options Panel */}
              {showRouteOptions && routeOptions.length > 0 && (
                <div className="bg-gray-50 border-b border-gray-200 px-4 py-3">
                  <h5 className="text-sm font-medium text-gray-700 mb-2">Available Routes:</h5>
                  <div className="grid gap-2">
                    {routeOptions.map((route, index) => (
                      <button
                        key={index}
                        onClick={() => {
                          console.log(`🎯 UI Route ${index + 1} selected`);
                          setSelectedRoute(index);
                          setRoutesDrawn(false);
                          setTimeout(() => drawRoute(), 100);
                        }}
                        className={`p-3 rounded-lg text-left transition-all ${
                          selectedRoute === index
                            ? 'bg-blue-100 border-2 border-blue-300 shadow-sm'
                            : 'bg-white border border-gray-200 hover:bg-gray-50'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <p className={`font-medium text-sm ${
                              selectedRoute === index ? 'text-blue-800' : 'text-gray-800'
                            }`}>
                              {route.name}
                            </p>
                            <p className="text-xs text-gray-600 mt-1">
                              {route.distance} • {route.duration} • {route.type}
                            </p>
                          </div>
                          {selectedRoute === index && (
                            <div className="flex items-center space-x-1">
                              <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
                              <span className="text-xs text-blue-600 font-medium">Active</span>
                            </div>
                          )}
                        </div>
                      </button>
                    ))}
                  </div>
                  <div className="mt-3 text-xs text-gray-500">
                    💡 Tip: Click any route on the map to select it, or use the buttons above
                  </div>
                </div>
              )}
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
              
              {/* Google Maps-like Directions Panel */}
              {showDirections && directions.length > 0 && (
                <div className="bg-white border-t border-gray-200">
                  <div className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-4 py-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <span>🧭</span>
                        <h4 className="font-semibold">Turn-by-turn directions</h4>
                      </div>
                      <button
                        onClick={() => setShowDirections(false)}
                        className="bg-white/20 hover:bg-white/30 px-2 py-1 rounded text-sm"
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                  
                  <div className="p-4">
                    <div className="flex items-center justify-between mb-4">
                      <div className="text-sm text-gray-600">
                        Route: {routeOptions[selectedRoute]?.name || 'Selected Route'}
                      </div>
                      <div className="flex items-center space-x-4 text-sm text-gray-600">
                        <span>📏 {routeOptions[selectedRoute]?.distance}</span>
                        <span>⏱️ {routeOptions[selectedRoute]?.duration}</span>
                      </div>
                    </div>
                    
                    <div className="space-y-3 max-h-64 overflow-y-auto">
                      {directions.map((step, index) => (
                        <div
                          key={index}
                          className={`flex items-start space-x-3 p-3 rounded-lg transition-all cursor-pointer ${
                            currentStep === index
                              ? 'bg-blue-50 border-l-4 border-blue-500'
                              : 'bg-gray-50 hover:bg-gray-100'
                          }`}
                          onClick={() => setCurrentStep(index)}
                        >
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                            currentStep === index
                              ? 'bg-blue-500 text-white'
                              : index < currentStep
                              ? 'bg-green-500 text-white'
                              : 'bg-gray-300 text-gray-600'
                          }`}>
                            {index === 0 ? '🚗' : 
                             index === directions.length - 1 ? '🏥' : 
                             index + 1}
                          </div>
                          <div className="flex-1">
                            <p className={`text-sm ${
                              currentStep === index ? 'text-blue-800 font-medium' : 'text-gray-700'
                            }`}>
                              {step.instruction}
                            </p>
                            {step.distance && (
                              <p className="text-xs text-gray-500 mt-1">
                                {step.distance}
                              </p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                    
                    <div className="mt-4 pt-3 border-t border-gray-200">
                      <div className="flex items-center justify-between">
                        <button
                          onClick={() => setCurrentStep(Math.max(0, currentStep - 1))}
                          disabled={currentStep === 0}
                          className="px-3 py-1 bg-gray-100 hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed rounded text-sm"
                        >
                          ← Previous
                        </button>
                        <div className="text-sm text-gray-600">
                          Step {currentStep + 1} of {directions.length}
                        </div>
                        <button
                          onClick={() => setCurrentStep(Math.min(directions.length - 1, currentStep + 1))}
                          disabled={currentStep === directions.length - 1}
                          className="px-3 py-1 bg-blue-500 hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded text-sm"
                        >
                          Next →
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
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
              <div className="flex items-center space-x-3 mt-3">
                <button
                  onClick={getTravelTime}
                  className="text-blue-600 hover:text-blue-700 text-sm font-medium"
                >
                  🔄 Refresh Travel Time
                </button>
                <a
                  href={`https://www.google.com/maps/dir/?api=1&origin=${location.latitude},${location.longitude}&destination=${HOSPITAL_LAT},${HOSPITAL_LNG}&travelmode=driving`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg text-sm font-medium flex items-center space-x-2 transition-colors"
                >
                  <span>🗺️</span>
                  <span>Open in Google Maps</span>
                </a>
              </div>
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
