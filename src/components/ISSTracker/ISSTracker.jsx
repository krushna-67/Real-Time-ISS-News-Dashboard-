import React, { useState, useEffect, useCallback, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Polyline, Popup } from 'react-leaflet';
import L from 'leaflet';
import axios from 'axios';
import { Rocket, Activity, MapPin, Users, RefreshCw } from 'lucide-react';
import { toast } from 'react-toastify';
import { calculateSpeed } from '../../utils/haversine';
import 'leaflet/dist/leaflet.css';
import './ISSTracker.css';

// Fix for default Leaflet icon
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
});

// Custom ISS Icon
const issIcon = new L.DivIcon({
  html: `<div style="background-color: #3b82f6; width: 24px; height: 24px; border-radius: 50%; border: 3px solid white; box-shadow: 0 0 10px rgba(0,0,0,0.5); display: flex; align-items: center; justify-content: center;"><svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"></path><path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"></path><path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0"></path><path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5"></path></svg></div>`,
  className: 'iss-icon-marker',
  iconSize: [24, 24],
  iconAnchor: [12, 12],
});

const ISSTracker = ({ onSpeedUpdate }) => {
  const [positions, setPositions] = useState([]);
  const [currentSpeed, setCurrentSpeed] = useState(0);
  const [locationName, setLocationName] = useState('Loading...');
  const [astros, setAstros] = useState({ number: 0, people: [] });
  const [isRefreshing, setIsRefreshing] = useState(false);
  const mapRef = useRef(null);

  const fetchISSLocation = useCallback(async () => {
    try {
      setIsRefreshing(true);
      const res = await axios.get('/api/iss-now');
      if (res.data.message === 'success') {
        const newPos = {
          lat: parseFloat(res.data.iss_position.latitude),
          lng: parseFloat(res.data.iss_position.longitude),
          timestamp: res.data.timestamp,
        };

        setPositions((prev) => {
          let updated = [...prev, newPos];
          // Keep last 15 positions
          if (updated.length > 15) updated = updated.slice(updated.length - 15);
          
          // Calculate speed if we have at least 2 points
          if (updated.length >= 2) {
            const p1 = updated[updated.length - 2];
            const p2 = updated[updated.length - 1];
            const timeDiff = p2.timestamp - p1.timestamp;
            const speed = calculateSpeed(p1, p2, timeDiff);
            setCurrentSpeed(speed);
            if (onSpeedUpdate) onSpeedUpdate(speed, p2.timestamp);
          }
          
          return updated;
        });

        // Reverse Geocoding
        fetchLocationName(newPos.lat, newPos.lng);
      }
    } catch (error) {
      console.error('Error fetching ISS location:', error);
      toast.error('Failed to fetch ISS location');
    } finally {
      setIsRefreshing(false);
    }
  }, [onSpeedUpdate]);

  const fetchLocationName = async (lat, lng) => {
    try {
      const res = await axios.get(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json&zoom=10`);
      if (res.data && res.data.address) {
        const address = res.data.address;
        const place = address.city || address.town || address.village || address.state || address.country || 'Ocean/Uncharted';
        setLocationName(place);
      } else {
        setLocationName('Ocean/Uncharted');
      }
    } catch (error) {
      setLocationName('Ocean/Uncharted');
    }
  };

  const fetchAstros = async () => {
    try {
      const res = await axios.get('/api/astros');
      if (res.data.message === 'success') {
        const issAstros = res.data.people.filter((p) => p.craft === 'ISS');
        setAstros({ number: issAstros.length, people: issAstros });
      }
    } catch (error) {
      console.error('Error fetching astros:', error);
    }
  };

  useEffect(() => {
    fetchAstros();
    fetchISSLocation();
    const intervalId = setInterval(fetchISSLocation, 15000);
    return () => clearInterval(intervalId);
  }, [fetchISSLocation]);

  // Auto-center map
  useEffect(() => {
    if (positions.length > 0 && mapRef.current) {
      const latest = positions[positions.length - 1];
      mapRef.current.setView([latest.lat, latest.lng], mapRef.current.getZoom());
    }
  }, [positions]);

  const latestPos = positions.length > 0 ? positions[positions.length - 1] : null;

  return (
    <div className="iss-container animate-fade-in">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2 style={{ fontSize: '1.25rem', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <Rocket className="brand-icon" /> Live ISS Tracker
        </h2>
        <button 
          onClick={fetchISSLocation} 
          disabled={isRefreshing}
          className="refresh-btn"
        >
          <RefreshCw size={16} className={isRefreshing ? 'spin' : ''} />
          Refresh
        </button>
      </div>

      <div className="iss-stats-grid">
        <div className="stat-card">
          <div className="stat-header">
            <MapPin size={16} /> Location
          </div>
          <div className="stat-value">{locationName}</div>
          {latestPos && (
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
              Lat: {latestPos.lat.toFixed(4)}, Lng: {latestPos.lng.toFixed(4)}
            </div>
          )}
        </div>
        
        <div className="stat-card">
          <div className="stat-header">
            <Activity size={16} /> Speed
          </div>
          <div className="stat-value">
            {currentSpeed > 0 ? currentSpeed.toLocaleString(undefined, { maximumFractionDigits: 0 }) : '--'} <span style={{ fontSize: '1rem', color: 'var(--text-muted)' }}>km/h</span>
          </div>
        </div>

        <div className="stat-card">
          <div className="stat-header">
            <Activity size={16} /> Trajectory Path
          </div>
          <div className="stat-value">{positions.length} / 15</div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
            Positions Tracked
          </div>
        </div>
      </div>

      <div className="map-container-wrapper">
        {latestPos ? (
          <MapContainer 
            center={[latestPos.lat, latestPos.lng]} 
            zoom={4} 
            scrollWheelZoom={true}
            ref={mapRef}
            style={{ height: '100%', width: '100%' }}
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            
            {positions.length > 1 && (
              <Polyline 
                positions={positions.map(p => [p.lat, p.lng])} 
                color="var(--accent-primary)" 
                weight={3} 
                dashArray="5, 10" 
              />
            )}
            
            <Marker position={[latestPos.lat, latestPos.lng]} icon={issIcon}>
              <Popup>
                <strong>ISS Current Location</strong><br/>
                Lat: {latestPos.lat.toFixed(4)}<br/>
                Lng: {latestPos.lng.toFixed(4)}
              </Popup>
            </Marker>
          </MapContainer>
        ) : (
          <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: 'var(--bg-secondary)' }}>
            <RefreshCw className="spin" size={32} color="var(--accent-primary)" />
          </div>
        )}
      </div>

      <div className="astros-section">
        <div className="astros-header">
          <Users size={20} className="brand-icon" /> 
          People in Space Right Now: {astros.number}
        </div>
        <div className="astros-list">
          {astros.people.length > 0 ? (
            astros.people.map((p, i) => (
              <div key={i} className="astro-badge">
                <Rocket size={14} /> {p.name}
              </div>
            ))
          ) : (
            <div style={{ color: 'var(--text-muted)' }}>Fetching astronauts...</div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ISSTracker;
