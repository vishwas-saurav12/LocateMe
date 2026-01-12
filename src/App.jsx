import { useState, useEffect } from "react";
import GlobeScene from "./GlobeScene";
import "./App.css";

function App() {
  const [coords, setCoords] = useState({ lat: 0, lng: 0 });
  const [inputLat, setInputLat] = useState("0");
  const [inputLng, setInputLng] = useState("0");
  const [locationInfo, setLocationInfo] = useState(null);
  const [loadingLocation, setLoadingLocation] = useState(false);

  // Fetch location info using reverse geocoding
  const fetchLocationInfo = async (lat, lng) => {
    setLoadingLocation(true);
    try {
      // Using OpenStreetMap Nominatim API for reverse geocoding (free, no API key needed)
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=10&addressdetails=1`,
        {
          headers: {
            'User-Agent': 'LatLongMapper/1.0'
          }
        }
      );
      
      if (response.ok) {
        const data = await response.json();
        setLocationInfo({
          city: data.address?.city || data.address?.town || data.address?.village || data.address?.municipality || "Unknown",
          state: data.address?.state || data.address?.province || "",
          country: data.address?.country || "Unknown",
          displayName: data.display_name || "Location found"
        });
      } else {
        setLocationInfo({ error: "Location not found" });
      }
    } catch (error) {
      console.error("Error fetching location:", error);
      setLocationInfo({ error: "Failed to fetch location info" });
    } finally {
      setLoadingLocation(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const lat = parseFloat(inputLat);
    const lng = parseFloat(inputLng);

    // Validate coordinates
    if (isNaN(lat) || isNaN(lng)) {
      alert("Please enter valid numbers");
      return;
    }
    if (lat < -90 || lat > 90) {
      alert("Latitude must be between -90 and 90");
      return;
    }
    if (lng < -180 || lng > 180) {
      alert("Longitude must be between -180 and 180");
      return;
    }

    setCoords({ lat, lng });
    fetchLocationInfo(lat, lng);
  };

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      alert("Geolocation is not supported by your browser");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
        setInputLat(lat.toFixed(6));
        setInputLng(lng.toFixed(6));
        setCoords({ lat, lng });
        fetchLocationInfo(lat, lng);
      },
      (error) => {
        alert(`Error getting location: ${error.message}`);
      }
    );
  };

  // Fetch location info on initial load
  useEffect(() => {
    fetchLocationInfo(coords.lat, coords.lng);
  }, []);

  return (
    <div className="app-root">
      <div className="controls">
        <h1>LatLong Mapper</h1>
        <form onSubmit={handleSubmit}>
          <div className="input-group">
            <label htmlFor="latitude">Latitude (-90 to 90)</label>
            <input
              id="latitude"
              type="text"
              value={inputLat}
              onChange={(e) => setInputLat(e.target.value)}
              placeholder="e.g., 40.7128"
            />
          </div>
          <div className="input-group">
            <label htmlFor="longitude">Longitude (-180 to 180)</label>
            <input
              id="longitude"
              type="text"
              value={inputLng}
              onChange={(e) => setInputLng(e.target.value)}
              placeholder="e.g., -74.0060"
            />
          </div>
          <div className="button-group">
            <button type="submit">Update Location</button>
            <button type="button" onClick={handleUseCurrentLocation}>
              Use My Location
            </button>
          </div>
        </form>
        <div className="current-coords">
          <p>
            <strong>Coordinates:</strong><br />
            {coords.lat.toFixed(6)}, {coords.lng.toFixed(6)}
          </p>
          {loadingLocation && (
            <p className="loading">Loading location info...</p>
          )}
          {locationInfo && !locationInfo.error && (
            <div className="location-info">
              <p><strong>📍 Location:</strong></p>
              <p className="city-name">{locationInfo.city}</p>
              {locationInfo.state && <p>{locationInfo.state}</p>}
              <p>{locationInfo.country}</p>
            </div>
          )}
          {locationInfo?.error && (
            <p className="error">{locationInfo.error}</p>
          )}
        </div>
      </div>
      <GlobeScene lat={coords.lat} lng={coords.lng} />
    </div>
  );
}

export default App;
