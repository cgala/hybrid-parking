'use client';

import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

// Leaflet pierde sus iconos por defecto al empaquetarse: los declaramos a mano.
const icono = L.icon({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

type MapaProps = {
  latitud: number;
  longitud: number;
  nombre: string;
};

function MapaGaraje({ latitud, longitud, nombre }: MapaProps) {
  return (
    <div className='mt-4 rounded-md overflow-hidden border'>
      <MapContainer
        center={[latitud, longitud]}
        zoom={15}
        scrollWheelZoom={false}
        className='h-[300px] w-full z-0'
      >
        <TileLayer
          attribution='&copy; OpenStreetMap contributors'
          url='https://tile.openstreetmap.org/{z}/{x}/{y}.png'
        />
        <Marker position={[latitud, longitud]} icon={icono}>
          <Popup>{nombre}</Popup>
        </Marker>
      </MapContainer>
    </div>
  );
}

export default MapaGaraje;
