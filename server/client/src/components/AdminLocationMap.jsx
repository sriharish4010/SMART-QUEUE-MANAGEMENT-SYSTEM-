import { useState, useEffect, useRef } from 'react';
import api from '../utils/api';
import { useLanguage } from '../context/LanguageContext';
import { useTranslation } from '../utils/translations';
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

// Hospital coordinates
const HOSPITAL_LAT = 10.9603;
const HOSPITAL_LNG = 78.0816;

const AdminLocationMap = () => {
  const { language } = useLanguage();
  const { t } = useTranslation(language);
  const [activePatients, setActivePatients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const mapRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markersRef = useRef([]);

  useEffect(() => {
    fetchActivePatients();
    const interval = setInterval(fetchActivePatients, 10000); // Refresh every 10 seconds
    return () => clearInterval(interval);
  }, []);

  // Initialize map when component mounts
  useEffect(() => {
    if (mapRef.current && !mapInstanceRef.current && window.L) {
      initializeMap();
    }
  }, []);

  // Update map markers when patients data changes
  useEffect(() => {
    if (mapInstanceRef.current && activePatients.length > 0) {
      updateMapMarkers();
    }
  }, [activePatients]);

  const fetchActivePatients = async () => {
    try {
      const token = localStorage.getItem('token');
      const user = JSON.parse(localStorage.getItem('user') || '{}');
      
      console.log('🔍 Debug - Current user:', user);
      console.log('🔍 Debug - User role:', user.role);
      console.log('🔍 Debug - Token exists:', !!token);
      
      if (!token) {
        setError('No authentication token found. Please logout and login again.');
        setLoading(false);
        return;
      }

      if (user.role !== 'admin') {
        setError(`You are logged in as ${user.role}. Please login as admin to view patient locations.`);
        setLoading(false);
        return;
      }

      const response = await api.get('/admin/active-patient-locations');
      
      console.log('✅ Patient locations loaded:', response.data.patients?.length || 0);
      setActivePatients(response.data.patients || []);
      setError(null);
      setLoading(false);
    } catch (err) {
      console.error('❌ Error loading patient locations:', err);
      console.error('❌ Error response:', err.response?.data);
      console.error('❌ Error status:', err.response?.status);
      
      if (err.response?.status === 403) {
        const user = JSON.parse(localStorage.getItem('user') || '{}');
        setError(`Access denied. You are logged in as "${user.role}". Please logout and login as admin.`);
      } else if (err.response?.status === 401) {
        setError('Session expired. Please logout and login again.');
      } else {
        setError(err.response?.data?.message || 'Failed to load patient locations');
      }
      setLoading(false);
    }
  };

  const initializeMap = () => {
    if (!window.L || mapInstanceRef.current) return;

    // Initialize map centered at hospital
    mapInstanceRef.current = L.map(mapRef.current, {
      center: [HOSPITAL_LAT, HOSPITAL_LNG],
      zoom: 13,
      zoomControl: true,
      scrollWheelZoom: true,
      dragging: true
    });

    // Add OpenStreetMap tiles
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© OpenStreetMap contributors',
      maxZoom: 19
    }).addTo(mapInstanceRef.current);

    // Add hospital marker
    const hospitalIcon = window.L.divIcon({
      className: 'hospital-marker',
      html: `
        <div style="
          width: 50px;
          height: 50px;
          background: #dc2626;
          border: 4px solid white;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 24px;
          box-shadow: 0 4px 12px rgba(0,0,0,0.3);
        ">🏥</div>
      `,
      iconSize: [50, 50],
      iconAnchor: [25, 50]
    });

    L.marker([HOSPITAL_LAT, HOSPITAL_LNG], {
      icon: hospitalIcon,
      title: 'Hospital'
    }).addTo(mapInstanceRef.current)
      .bindPopup(`
        <div style="padding: 10px; min-width: 200px;">
          <h3 style="margin: 0 0 8px 0; color: #dc2626; font-weight: bold;">🏥 Hospital</h3>
          <p style="margin: 0; color: #374151;">Smart Queue Management Hospital</p>
          <p style="margin: 4px 0 0 0; font-size: 11px; color: #9ca3af;">
            ${HOSPITAL_LAT.toFixed(6)}, ${HOSPITAL_LNG.toFixed(6)}
          </p>
        </div>
      `);
  };

  const updateMapMarkers = () => {
    if (!mapInstanceRef.current || !window.L) return;

    // Clear existing patient markers
    markersRef.current.forEach(marker => mapInstanceRef.current.removeLayer(marker));
    markersRef.current = [];

    const bounds = [[HOSPITAL_LAT, HOSPITAL_LNG]];

    // Add marker for each patient with location
    activePatients.forEach((patient) => {
      if (!patient.location) return;

      const { latitude, longitude } = patient.location;
      bounds.push([latitude, longitude]);

      // Determine marker color based on distance
      let markerColor = '#3b82f6'; // Blue default
      if (patient.location.distance < 500) markerColor = '#22c55e'; // Green - arrived
      else if (patient.location.distance < 1000) markerColor = '#f97316'; // Orange - near
      else if (patient.location.distance < 5000) markerColor = '#3b82f6'; // Blue - approaching

      const patientIcon = window.L.divIcon({
        className: 'patient-marker',
        html: `
          <div style="
            width: 40px;
            height: 40px;
            background: ${markerColor};
            border: 3px solid white;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 16px;
            font-weight: bold;
            color: white;
            box-shadow: 0 2px 8px rgba(0,0,0,0.3);
          ">${patient.tokenNumber}</div>
        `,
        iconSize: [40, 40],
        iconAnchor: [20, 40]
      });

      const marker = L.marker([latitude, longitude], {
        icon: patientIcon,
        title: patient.patientName
      }).addTo(mapInstanceRef.current);

      marker.bindPopup(`
        <div style="padding: 12px; min-width: 250px;">
          <h3 style="margin: 0 0 10px 0; color: #1f2937; font-weight: bold;">
            Token #${patient.tokenNumber}
          </h3>
          <p style="margin: 5px 0; color: #374151;"><strong>Patient:</strong> ${patient.patientName}</p>
          <p style="margin: 5px 0; color: #374151;"><strong>Doctor:</strong> Dr. ${patient.doctorName}</p>
          <p style="margin: 5px 0; color: #374151;"><strong>Queue Position:</strong> #${patient.queuePosition}</p>
          <p style="margin: 5px 0; color: #374151;"><strong>Distance:</strong> ${formatDistance(patient.location.distance)}</p>
          <p style="margin: 5px 0; color: #374151;"><strong>Status:</strong> ${getStatusText(patient.location.distance)}</p>
          <p style="margin: 8px 0 0 0; font-size: 11px; color: #6b7280;">
            Last update: ${new Date(patient.location.lastUpdate).toLocaleTimeString()}
          </p>
        </div>
      `);

      markersRef.current.push(marker);
    });

    // Fit map to show all markers
    if (bounds.length > 1) {
      mapInstanceRef.current.fitBounds(bounds, { padding: [50, 50] });
    }
  };

  const formatDistance = (meters) => {
    if (!meters) return 'Unknown';
    if (meters < 1000) {
      return `${Math.round(meters)}m`;
    }
    return `${(meters / 1000).toFixed(2)}km`;
  };

  const formatETA = (minutes) => {
    if (!minutes) return 'Unknown';
    if (minutes < 60) {
      return `${Math.round(minutes)} min`;
    }
    const hours = Math.floor(minutes / 60);
    const mins = Math.round(minutes % 60);
    return `${hours}h ${mins}m`;
  };

  const getStatusColor = (distance) => {
    if (!distance) return 'gray';
    if (distance < 500) return '#2ecc71'; // Green - Very close
    if (distance < 1000) return '#f39c12'; // Orange - Near
    if (distance < 5000) return '#3498db'; // Blue - Approaching
    return '#95a5a6'; // Gray - Far
  };

  const getStatusText = (distance) => {
    if (!distance) return 'Location unavailable';
    if (distance < 500) return '🟢 Arrived at hospital';
    if (distance < 1000) return '🟠 Very near hospital';
    if (distance < 5000) return '🔵 Approaching hospital';
    return '⚪ En route';
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
        <p>Loading patient locations...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="error-container">
        <p className="error-message">❌ {error}</p>
        <button onClick={fetchActivePatients} className="retry-button">
          🔄 Retry
        </button>
        <div style={{ marginTop: '20px', padding: '15px', background: '#f8f9fa', borderRadius: '8px', maxWidth: '500px' }}>
          <p style={{ fontSize: '0.9rem', color: '#666', marginBottom: '10px' }}>
            <strong>Troubleshooting Tips:</strong>
          </p>
          <ul style={{ textAlign: 'left', fontSize: '0.85rem', color: '#666', lineHeight: '1.6' }}>
            <li>Make sure you're logged in as an <strong>Admin</strong></li>
            <li>Try logging out and logging back in</li>
            <li>Check if appointments exist in the system</li>
            <li>Verify server is running on port 5000</li>
          </ul>
        </div>
      </div>
    );
  }

  if (activePatients.length === 0) {
    return (
      <div className="empty-container">
        <p className="empty-message">📍 {t('noActivePatientsLocation')}</p>
        <small>{t('patientsWillAppearLocation')}</small>
      </div>
    );
  }

  return (
    <div className="admin-location-map">
      <div className="map-header">
        <h2>📍 Active Patient Locations</h2>
        <p className="subtitle">
          Tracking {activePatients.length} patient(s) • Updates every 10 seconds
        </p>
      </div>

      {/* Interactive Map */}
      <div className="map-container">
        <div 
          ref={mapRef}
          style={{ 
            width: '100%', 
            height: '500px', 
            borderRadius: '12px',
            overflow: 'hidden',
            boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
          }}
        ></div>
        <div className="map-legend">
          <div className="legend-item">
            <div className="legend-icon" style={{ background: '#dc2626' }}>🏥</div>
            <span>Hospital</span>
          </div>
          <div className="legend-item">
            <div className="legend-icon" style={{ background: '#22c55e' }}></div>
            <span>Arrived (&lt; 500m)</span>
          </div>
          <div className="legend-item">
            <div className="legend-icon" style={{ background: '#f97316' }}></div>
            <span>Near (&lt; 1km)</span>
          </div>
          <div className="legend-item">
            <div className="legend-icon" style={{ background: '#3b82f6' }}></div>
            <span>Approaching (&lt; 5km)</span>
          </div>
        </div>
      </div>

      {/* Patient Cards Grid */}
      <div className="location-grid">
        {activePatients.map((patient) => (
          <div key={patient.appointmentId} className="location-card">
            <div className="card-header">
              <div className="token-badge" style={{ backgroundColor: getStatusColor(patient.location?.distance) }}>
                Token #{patient.tokenNumber}
              </div>
              <div className="position-badge">
                Position: {patient.queuePosition}
              </div>
            </div>

            <div className="patient-info">
              <h3>{patient.patientName}</h3>
              <p className="doctor-name">👨‍⚕️ Dr. {patient.doctorName}</p>
              <p className="appointment-time">
                🕐 {new Date(patient.appointmentDate).toLocaleString()}
              </p>
            </div>

            {patient.location ? (
              <>
                <div className="location-status">
                  <div className="status-indicator">
                    {getStatusText(patient.location.distance)}
                  </div>
                </div>

                <div className="location-details">
                  <div className="detail-row">
                    <span className="detail-label">📏 Distance:</span>
                    <span className="detail-value">
                      {formatDistance(patient.location.distance)}
                    </span>
                  </div>

                  <div className="detail-row">
                    <span className="detail-label">⏱️ ETA:</span>
                    <span className="detail-value">
                      {formatETA(patient.location.eta)}
                    </span>
                  </div>

                  <div className="detail-row">
                    <span className="detail-label">🎯 Accuracy:</span>
                    <span className="detail-value">
                      ±{Math.round(patient.location.accuracy)}m
                    </span>
                  </div>

                  <div className="detail-row">
                    <span className="detail-label">🕐 Last Update:</span>
                    <span className="detail-value">
                      {new Date(patient.location.lastUpdate).toLocaleTimeString()}
                    </span>
                  </div>

                  {patient.location.trackingEnabled && (
                    <div className="tracking-active">
                      ✅ Live tracking active
                    </div>
                  )}
                </div>

                <div className="coordinates">
                  <small>
                    📍 {patient.location.latitude.toFixed(6)}, {patient.location.longitude.toFixed(6)}
                  </small>
                </div>

                {/* Individual Patient Map */}
                <div className="patient-mini-map" id={`map-${patient.appointmentId}`}>
                  <iframe
                    width="100%"
                    height="200"
                    frameBorder="0"
                    style={{ border: 0, borderRadius: '8px' }}
                    src={`https://www.openstreetmap.org/export/embed.html?bbox=${patient.location.longitude - 0.01},${patient.location.latitude - 0.01},${patient.location.longitude + 0.01},${patient.location.latitude + 0.01}&layer=mapnik&marker=${patient.location.latitude},${patient.location.longitude}`}
                    allowFullScreen
                    title={`Map for ${patient.patientName}`}
                  ></iframe>
                  <div style={{ marginTop: '8px', textAlign: 'center' }}>
                    <a 
                      href={`https://www.google.com/maps/dir/?api=1&origin=${HOSPITAL_LAT},${HOSPITAL_LNG}&destination=${patient.location.latitude},${patient.location.longitude}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        color: '#3b82f6',
                        textDecoration: 'none',
                        fontSize: '0.85rem',
                        fontWeight: '600'
                      }}
                    >
                      🗺️ View Route in Google Maps →
                    </a>
                  </div>
                </div>
              </>
            ) : (
              <div className="no-location">
                <p>📍 Location tracking not started</p>
                <small>Patient has not enabled location sharing yet</small>
              </div>
            )}
          </div>
        ))}
      </div>

      <style>{`
        .admin-location-map {
          padding: 20px;
          background: #f8f9fa;
          min-height: 100vh;
        }

        .map-header {
          text-align: center;
          margin-bottom: 30px;
        }

        .map-header h2 {
          color: #2c3e50;
          font-size: 2rem;
          margin: 0 0 10px 0;
        }

        .subtitle {
          color: #7f8c8d;
          font-size: 0.95rem;
        }

        .map-container {
          background: white;
          padding: 20px;
          border-radius: 16px;
          margin-bottom: 30px;
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
        }

        .map-legend {
          display: flex;
          justify-content: center;
          align-items: center;
          gap: 20px;
          margin-top: 20px;
          flex-wrap: wrap;
        }

        .legend-item {
          display: flex;
          align-items: center;
          gap: 8px;
          background: #f8f9fa;
          padding: 8px 16px;
          border-radius: 20px;
          font-size: 0.9rem;
          color: #2c3e50;
        }

        .legend-icon {
          width: 24px;
          height: 24px;
          border-radius: 50%;
          border: 2px solid white;
          box-shadow: 0 2px 4px rgba(0,0,0,0.2);
          display: flex;
          align-items: center;
          justify-content: center;
          font-size: 14px;
        }

        .loading-container,
        .error-container,
        .empty-container {
          display: flex;
          flex-direction: column;
          align-items: center;
          justify-content: center;
          min-height: 400px;
          text-align: center;
        }

        .spinner {
          width: 50px;
          height: 50px;
          border: 4px solid #ecf0f1;
          border-top: 4px solid #3498db;
          border-radius: 50%;
          animation: spin 1s linear infinite;
          margin-bottom: 20px;
        }

        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }

        .error-message {
          color: #e74c3c;
          font-size: 1.2rem;
          margin-bottom: 20px;
        }

        .retry-button {
          padding: 10px 30px;
          background: #3498db;
          color: white;
          border: none;
          border-radius: 6px;
          cursor: pointer;
          font-size: 1rem;
        }

        .retry-button:hover {
          background: #2980b9;
        }

        .empty-message {
          font-size: 1.3rem;
          color: #7f8c8d;
          margin-bottom: 10px;
        }

        .location-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(350px, 1fr));
          gap: 25px;
          margin-top: 20px;
        }

        .location-card {
          background: white;
          border-radius: 12px;
          padding: 20px;
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
          transition: transform 0.2s, box-shadow 0.2s;
        }

        .location-card:hover {
          transform: translateY(-5px);
          box-shadow: 0 8px 20px rgba(0, 0, 0, 0.15);
        }

        .card-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 15px;
        }

        .token-badge {
          padding: 8px 16px;
          color: white;
          border-radius: 20px;
          font-weight: 600;
          font-size: 0.95rem;
        }

        .position-badge {
          padding: 6px 12px;
          background: #ecf0f1;
          color: #2c3e50;
          border-radius: 15px;
          font-size: 0.85rem;
          font-weight: 600;
        }

        .patient-info {
          margin-bottom: 15px;
          padding-bottom: 15px;
          border-bottom: 2px solid #ecf0f1;
        }

        .patient-info h3 {
          margin: 0 0 8px 0;
          color: #2c3e50;
          font-size: 1.3rem;
        }

        .doctor-name,
        .appointment-time {
          margin: 5px 0;
          color: #7f8c8d;
          font-size: 0.9rem;
        }

        .location-status {
          margin: 15px 0;
          text-align: center;
        }

        .status-indicator {
          display: inline-block;
          padding: 8px 16px;
          background: #ecf0f1;
          border-radius: 20px;
          font-weight: 600;
          font-size: 0.9rem;
        }

        .location-details {
          background: #f8f9fa;
          border-radius: 8px;
          padding: 15px;
          margin: 15px 0;
        }

        .detail-row {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 8px 0;
          border-bottom: 1px solid #ecf0f1;
        }

        .detail-row:last-child {
          border-bottom: none;
        }

        .detail-label {
          color: #7f8c8d;
          font-size: 0.9rem;
        }

        .detail-value {
          color: #2c3e50;
          font-weight: 600;
          font-size: 0.95rem;
        }

        .tracking-active {
          margin-top: 10px;
          padding: 8px;
          background: #d5f4e6;
          color: #27ae60;
          border-radius: 6px;
          text-align: center;
          font-weight: 600;
          font-size: 0.85rem;
        }

        .coordinates {
          margin-top: 15px;
          padding-top: 15px;
          border-top: 1px solid #ecf0f1;
          text-align: center;
        }

        .coordinates small {
          color: #95a5a6;
          font-family: monospace;
        }

        .patient-mini-map {
          margin-top: 20px;
          padding: 15px;
          background: #f8f9fa;
          border-radius: 12px;
          border: 2px solid #e9ecef;
        }

        .patient-mini-map iframe {
          box-shadow: 0 2px 8px rgba(0,0,0,0.1);
        }

        .no-location {
          text-align: center;
          padding: 30px;
          background: #f8f9fa;
          border-radius: 8px;
          margin: 15px 0;
        }

        .no-location p {
          color: #7f8c8d;
          font-size: 1.1rem;
          margin: 0 0 8px 0;
        }

        .no-location small {
          color: #95a5a6;
        }

        @media (max-width: 768px) {
          .location-grid {
            grid-template-columns: 1fr;
          }

          .map-header h2 {
            font-size: 1.5rem;
          }
        }
      `}</style>
    </div>
  );
};

export default AdminLocationMap;
