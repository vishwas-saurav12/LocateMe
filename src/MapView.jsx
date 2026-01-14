import { useEffect, useRef } from "react";
import { MapContainer, TileLayer, Marker, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

// Fix for default marker icon in React-Leaflet
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
  iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
});

// Component to handle map zoom and pan when coordinates change
function MapController({ lat, lng, zoom }) {
  const map = useMap();

  useEffect(() => {
    if (lat !== undefined && lng !== undefined) {
      map.flyTo([lat, lng], zoom, {
        duration: 1.5, // Animation duration in seconds
        easeLinearity: 0.25,
      });
    }
  }, [lat, lng, zoom, map]);

  return null;
}

export default function MapView({ lat, lng }) {
  const mapRef = useRef(null);

  // Determine zoom level based on whether coordinates are set
  // Show world view at zoom 2 when no specific location, zoom to 12 when coordinates are entered
  const isWorldView = lat === 0 && lng === 0;
  const zoomLevel = isWorldView ? 2 : 12;

  return (
    <MapContainer
      ref={mapRef}
      center={isWorldView ? [20, 0] : [lat, lng]}
      zoom={zoomLevel}
      style={{ width: "100%", height: "100%" }}
      zoomControl={true}
      scrollWheelZoom={true}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {!isWorldView && (
        <>
          <Marker position={[lat, lng]} />
          <MapController lat={lat} lng={lng} zoom={zoomLevel} />
        </>
      )}
    </MapContainer>
  );
}
