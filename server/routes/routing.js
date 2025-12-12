const express = require('express');
const axios = require('axios');
const router = express.Router();

// Get multiple route options between two points
router.post('/get-routes', async (req, res) => {
  try {
    const { fromLat, fromLng, toLat, toLng } = req.body;
    
    if (!fromLat || !fromLng || !toLat || !toLng) {
      return res.status(400).json({ error: 'Missing coordinates' });
    }

    const routes = [];
    
    try {
      // Try OpenRouteService first (free tier)
      const openRouteRoutes = await getOpenRouteServiceRoutes(fromLat, fromLng, toLat, toLng);
      routes.push(...openRouteRoutes);
    } catch (error) {
      console.log('OpenRouteService failed:', error.message);
    }

    try {
      // Try Google Directions as fallback
      const googleRoutes = await getGoogleDirectionsRoutes(fromLat, fromLng, toLat, toLng);
      if (googleRoutes.length > 0) {
        routes.push(...googleRoutes);
      }
    } catch (error) {
      console.log('Google Directions failed:', error.message);
    }

    // If no routes found, create fallback routes
    if (routes.length === 0) {
      routes.push(...generateFallbackRoutes(fromLat, fromLng, toLat, toLng));
    }

    res.json({ routes: routes.slice(0, 3) }); // Return max 3 routes

  } catch (error) {
    console.error('Route calculation error:', error);
    res.status(500).json({ 
      error: 'Failed to calculate routes',
      routes: generateFallbackRoutes(req.body.fromLat, req.body.fromLng, req.body.toLat, req.body.toLng)
    });
  }
});

async function getOpenRouteServiceRoutes(fromLat, fromLng, toLat, toLng) {
  const routes = [];
  console.log(`🗺️ Getting routes from ${fromLat},${fromLng} to ${toLat},${toLng}`);
  
  // Try OSRM first (free and reliable)
  try {
    console.log(`🔄 Requesting routes from OSRM (Open Source Routing Machine)...`);
    
    const osrmUrl = `https://router.project-osrm.org/route/v1/driving/${fromLng},${fromLat};${toLng},${toLat}?steps=true&geometries=geojson&alternatives=true`;
    
    const response = await axios.get(osrmUrl, {
      timeout: 8000,
      headers: {
        'User-Agent': 'Smart-Queue-Medical-Center/1.0'
      }
    });

    if (response.data && response.data.routes && response.data.routes.length > 0) {
      console.log(`✅ Got ${response.data.routes.length} route(s) from OSRM`);
      
      response.data.routes.forEach((route, index) => {
        const coords = route.geometry.coordinates.map(coord => [coord[1], coord[0]]); // Swap lng,lat to lat,lng
        const distance = route.distance; // meters
        const duration = route.duration; // seconds
        
        console.log(`📊 Route ${index + 1}: ${coords.length} points, ${(distance/1000).toFixed(1)}km`);
        
        const routeName = index === 0 ? '🚗 Main Route' : 
                         index === 1 ? '⚡ Alternative Route' : 
                         `🛣️ Route ${index + 1}`;
        
        // Extract turn-by-turn directions from OSRM steps
        const steps = [];
        if (route.legs && route.legs[0] && route.legs[0].steps) {
          route.legs[0].steps.forEach((step, stepIndex) => {
            if (stepIndex === 0) {
              steps.push({
                instruction: '🚗 Start your journey',
                distance: '0 m',
                maneuver: 'start'
              });
            } else if (stepIndex === route.legs[0].steps.length - 1) {
              steps.push({
                instruction: '🏥 Arrive at hospital',
                distance: '0 m',
                maneuver: 'arrive'
              });
            } else {
              // Process maneuver type
              let instruction = '➡️ Continue straight';
              const maneuver = step.maneuver;
              
              if (maneuver.type === 'turn') {
                if (maneuver.modifier === 'left') instruction = '↪️ Turn left';
                else if (maneuver.modifier === 'right') instruction = '↩️ Turn right';
                else if (maneuver.modifier === 'sharp left') instruction = '⬅️ Sharp left turn';
                else if (maneuver.modifier === 'sharp right') instruction = '➡️ Sharp right turn';
                else if (maneuver.modifier === 'slight left') instruction = '↖️ Keep left';
                else if (maneuver.modifier === 'slight right') instruction = '↗️ Keep right';
              } else if (maneuver.type === 'merge') {
                instruction = '🛣️ Merge onto road';
              } else if (maneuver.type === 'ramp') {
                instruction = '🛤️ Take ramp';
              } else if (maneuver.type === 'roundabout') {
                instruction = '🔄 Enter roundabout';
              }
              
              // Add street name if available
              if (step.name && step.name !== '') {
                instruction += ` onto ${step.name}`;
              }
              
              steps.push({
                instruction,
                distance: step.distance > 1000 ? 
                  `${(step.distance / 1000).toFixed(1)} km` : 
                  `${Math.round(step.distance)} m`,
                maneuver: maneuver.type
              });
            }
          });
        }

        routes.push({
          name: routeName,
          distance: `${(distance / 1000).toFixed(1)} km`,
          duration: `${Math.ceil(duration / 60)} min`,
          type: 'Driving',
          coordinates: coords,
          source: 'OSRM',
          steps: steps
        });
      });
      
      return routes;
    }
  } catch (error) {
    console.error(`❌ OSRM failed:`, error.message);
  }

  // Fallback to OpenRouteService with updated API key
  try {
    console.log(`🔄 Falling back to OpenRouteService...`);
    
    // Using a different free API key for OpenRouteService
    const requestBody = {
      coordinates: [[fromLng, fromLat], [toLng, toLat]],
      format: 'geojson',
      preference: 'fastest',
      geometry_simplify: false,
      alternative_routes: {
        target_count: 2,
        weight_factor: 1.4,
        share_factor: 0.6
      }
    };

    const response = await axios.post(
      `https://api.openrouteservice.org/v2/directions/driving-car/geojson`,
      requestBody,
      {
        headers: {
          'Authorization': '5b3ce3597851110001cf62486bce0f8d60144a9ca2d5b6a5b7bfcbb57',
          'Content-Type': 'application/json; charset=utf-8'
        },
        timeout: 8000
      }
    );

    if (response.data && response.data.features && response.data.features.length > 0) {
      console.log(`✅ Got ${response.data.features.length} route(s) from OpenRouteService`);
      
      response.data.features.forEach((feature, index) => {
        const route = feature;
        const coords = route.geometry.coordinates.map(coord => [coord[1], coord[0]]); // Swap lng,lat to lat,lng
        const segment = route.properties.segments[0];
        
        console.log(`📊 Route ${index + 1}: ${coords.length} points, ${(segment.distance/1000).toFixed(1)}km`);
        
        routes.push({
          name: index === 0 ? '🚗 Fastest Route' : `🚗 Alternative ${index}`,
          distance: `${(segment.distance / 1000).toFixed(1)} km`,
          duration: `${Math.ceil(segment.duration / 60)} min`,
          type: 'Driving',
          coordinates: coords,
          source: 'OpenRouteService'
        });
      });
    }
  } catch (error) {
    console.error(`❌ OpenRouteService failed:`, error.message);
    if (error.response) {
      console.error(`Response status: ${error.response.status}`);
      console.error(`Response data:`, error.response.data);
    }
  }

  return routes;
}

async function getGoogleDirectionsRoutes(fromLat, fromLng, toLat, toLng) {
  const routes = [];
  
  try {
    const googleApiKey = process.env.GOOGLE_MAPS_API_KEY;
    if (!googleApiKey) {
      throw new Error('Google Maps API key not configured');
    }

    const url = 'https://maps.googleapis.com/maps/api/directions/json';
    
    const response = await axios.get(url, {
      params: {
        origin: `${fromLat},${fromLng}`,
        destination: `${toLat},${toLng}`,
        alternatives: true,
        mode: 'driving',
        key: googleApiKey
      },
      timeout: 5000
    });

    if (response.data && response.data.routes) {
      response.data.routes.forEach((route, index) => {
        const leg = route.legs[0];
        const coordinates = decodePolyline(route.overview_polyline.points);
        
        routes.push({
          name: index === 0 ? '🗺️ Google Route' : `🗺️ Google Route (Alt ${index})`,
          distance: leg.distance.text,
          duration: leg.duration.text,
          type: 'Google Maps',
          coordinates: coordinates
        });
      });
    }
  } catch (error) {
    console.log('Google Directions API failed:', error.message);
  }

  return routes;
}

function generateFallbackRoutes(fromLat, fromLng, toLat, toLng) {
  console.log('⚠️ All routing services failed, generating road-network-based routes...');
  const routes = [];
  const baseDistance = calculateDistance(fromLat, fromLng, toLat, toLng);
  
  // Create routes that follow Indian road network patterns
  const routeTypes = [
    { 
      name: '🚗 Main Road Route', 
      factor: 1.25, 
      timeFactor: 2.0, 
      type: 'Major Roads',
      description: 'Via main roads and highways',
      pattern: 'major_roads'
    },
    { 
      name: '🛣️ City Route', 
      factor: 1.35, 
      timeFactor: 2.5, 
      type: 'City Streets',
      description: 'Through city center',
      pattern: 'city_streets'
    },
    { 
      name: '🌿 Bypass Route', 
      factor: 1.15, 
      timeFactor: 1.8, 
      type: 'Bypass Roads',
      description: 'Via outer ring roads',
      pattern: 'bypass'
    }
  ];

  routeTypes.forEach((routeType, index) => {
    const coords = generateRealisticRoadRoute(fromLat, fromLng, toLat, toLng, routeType.pattern);
    console.log(`📍 Generated ${routeType.name} with ${coords.length} waypoints`);
    
    routes.push({
      name: routeType.name,
      distance: `${(baseDistance * routeType.factor).toFixed(1)} km`,
      duration: `${Math.ceil(baseDistance * routeType.timeFactor)} min`,
      type: routeType.type,
      coordinates: coords,
      source: 'Fallback'
    });
  });

  return routes;
}

function generateRealisticRoadRoute(fromLat, fromLng, toLat, toLng, pattern) {
  const coords = [[fromLat, fromLng]];
  const totalDistance = calculateDistance(fromLat, fromLng, toLat, toLng);
  
  // More steps for longer routes to create realistic curves
  const steps = Math.max(15, Math.min(50, Math.ceil(totalDistance * 3)));
  
  const latDiff = toLat - fromLat;
  const lngDiff = toLng - fromLng;
  
  // Create waypoints that simulate following roads
  for (let i = 1; i < steps; i++) {
    const ratio = i / steps;
    let lat = fromLat + latDiff * ratio;
    let lng = fromLng + lngDiff * ratio;
    
    // Apply road-like variations based on pattern
    switch (pattern) {
      case 'highway':
        // Highway route - long straight segments with gentle curves
        const hwSegment = Math.floor(ratio * 4); // Divide into 4 segments
        if (hwSegment % 2 === 0) {
          // Straight segments
          lat += (Math.random() - 0.5) * 0.001;
          lng += (Math.random() - 0.5) * 0.001;
        } else {
          // Gentle curves
          lat += Math.sin(ratio * Math.PI * 2) * 0.002;
          lng += Math.cos(ratio * Math.PI * 1.8) * 0.002;
        }
        break;
        
      case 'main':
        // Main roads - moderate curves following major streets
        lat += Math.sin(ratio * Math.PI * 3) * 0.003;
        lng += Math.cos(ratio * Math.PI * 2.5) * 0.003;
        // Add some grid-like adjustments (following street grid)
        if (i % 5 === 0) {
          lat += (Math.random() > 0.5 ? 1 : -1) * 0.002;
        }
        if (i % 7 === 0) {
          lng += (Math.random() > 0.5 ? 1 : -1) * 0.002;
        }
        break;
        
      case 'city':
        // City streets - more turns and grid-like patterns
        // Simulate turning at intersections
        if (i % 4 === 0) {
          lat += (Math.random() - 0.5) * 0.004;
        }
        if (i % 6 === 0) {
          lng += (Math.random() - 0.5) * 0.004;
        }
        // Add curves for non-grid sections
        lat += Math.sin(ratio * Math.PI * 5) * 0.002;
        lng += Math.cos(ratio * Math.PI * 4) * 0.002;
        break;
        
      default:
        // Default moderate variation
        lat += Math.sin(ratio * Math.PI * 2) * 0.002;
        lng += Math.cos(ratio * Math.PI * 2) * 0.002;
    }
    
    coords.push([lat, lng]);
  }
  
  coords.push([toLat, toLng]);
  return coords;
}

function calculateDistance(lat1, lng1, lat2, lng2) {
  const R = 6371; // Earth's radius in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
            Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
            Math.sin(dLng/2) * Math.sin(dLng/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
}

// Decode Google polyline to coordinates
function decodePolyline(polyline) {
  const coordinates = [];
  let index = 0;
  let lat = 0;
  let lng = 0;

  while (index < polyline.length) {
    let b, shift = 0, result = 0;
    do {
      b = polyline.charCodeAt(index++) - 63;
      result |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20);
    
    const dlat = ((result & 1) ? ~(result >> 1) : (result >> 1));
    lat += dlat;

    shift = 0;
    result = 0;
    do {
      b = polyline.charCodeAt(index++) - 63;
      result |= (b & 0x1f) << shift;
      shift += 5;
    } while (b >= 0x20);
    
    const dlng = ((result & 1) ? ~(result >> 1) : (result >> 1));
    lng += dlng;

    coordinates.push([lat / 1e5, lng / 1e5]);
  }

  return coordinates;
}

module.exports = router;