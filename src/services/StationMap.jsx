import { GoogleMap, LoadScript, Marker, InfoWindow } from '@react-google-maps/api'
import { useState } from 'react'

const mapContainerStyle = { width: '100%', height: '600px' }
const sriLankaCenter = { lat: 7.8731, lng: 80.7718 }

export default function StationMap() {
  const [selected, setSelected] = useState(null)
  const [stations, setStations] = useState([])
  
  const handleLoad = (map) => {
    const service = new window.google.maps.places.PlacesService(map)
    service.nearbySearch(
      {
        location: sriLankaCenter,
        radius: 200000, // ~200km
        type: 'electric_vehicle_charging_station'
      },
      (results, status) => {
        if (status === window.google.maps.places.PlacesServiceStatus.OK) {
          setStations(results)
        }
      }
    )
  }

  return (
    <LoadScript googleMapsApiKey={process.env.REACT_APP_GOOGLE_MAPS_KEY} libraries={['places']}>
      <GoogleMap
        mapContainerStyle={mapContainerStyle}
        center={sriLankaCenter}
        zoom={7}
        onLoad={handleLoad}
      >
        {stations.map((s, i) => (
          <Marker
            key={i}
            position={{
              lat: s.geometry.location.lat(),
              lng: s.geometry.location.lng(),
            }}
            onClick={() => setSelected(s)}
          />
        ))}

        {selected && (
          <InfoWindow
            position={{
              lat: selected.geometry.location.lat(),
              lng: selected.geometry.location.lng(),
            }}
            onCloseClick={() => setSelected(null)}
          >
            <div>
              <h4 className="font-semibold">{selected.name}</h4>
              <p className="text-sm">{selected.vicinity}</p>
            </div>
          </InfoWindow>
        )}
      </GoogleMap>
    </LoadScript>
  )
}
