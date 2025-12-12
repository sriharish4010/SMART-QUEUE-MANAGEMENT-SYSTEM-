console.log('📍 Testing fallback route generation...');

const fromLat = 11.85268;
const fromLng = 78.047632;
const toLat = 10.9603;
const toLng = 78.0816;

function calculateDistance(lat1, lng1, lat2, lng2) {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLng = (lng2 - lng1) * Math.PI / 180;
  const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
            Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
            Math.sin(dLng/2) * Math.sin(dLng/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
}

function generateRealisticRoadRoute(fromLat, fromLng, toLat, toLng, pattern) {
  const coords = [[fromLat, fromLng]];
  const totalDistance = calculateDistance(fromLat, fromLng, toLat, toLng);
  const steps = Math.max(15, Math.min(50, Math.ceil(totalDistance * 3)));
  
  const latDiff = toLat - fromLat;
  const lngDiff = toLng - fromLng;
  
  for (let i = 1; i < steps; i++) {
    const ratio = i / steps;
    let lat = fromLat + latDiff * ratio;
    let lng = fromLng + lngDiff * ratio;
    
    switch (pattern) {
      case 'main':
        lat += Math.sin(ratio * Math.PI * 3) * 0.003;
        lng += Math.cos(ratio * Math.PI * 2.5) * 0.003;
        if (i % 5 === 0) lat += (Math.random() > 0.5 ? 1 : -1) * 0.002;
        if (i % 7 === 0) lng += (Math.random() > 0.5 ? 1 : -1) * 0.002;
        break;
    }
    
    coords.push([lat, lng]);
  }
  
  coords.push([toLat, toLng]);
  return coords;
}

const route = generateRealisticRoadRoute(fromLat, fromLng, toLat, toLng, 'main');
console.log(`✅ Generated route with ${route.length} points`);
console.log('📍 First 5 points:', route.slice(0, 5));
console.log('📍 Last 5 points:', route.slice(-5));

// Simple direct test
console.log('🧪 Direct distance:', calculateDistance(fromLat, fromLng, toLat, toLng).toFixed(2), 'km');