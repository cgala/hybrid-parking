'use client';

import { useEffect, useRef, useState } from 'react';
import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';

// Mismo truco que en MapaGaraje: Leaflet pierde sus iconos al empaquetarse.
const icono = L.icon({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
});

type Posicion = [number, number];

// Escucha los clics del mapa y permite arrastrar el pin.
function MarcadorElegible({
  posicion,
  alCambiar,
}: {
  posicion: Posicion;
  alCambiar: (p: Posicion) => void;
}) {
  useMapEvents({
    click(evento) {
      alCambiar([evento.latlng.lat, evento.latlng.lng]);
    },
  });
  return (
    <Marker
      position={posicion}
      icon={icono}
      draggable
      eventHandlers={{
        dragend(evento) {
          const punto = evento.target.getLatLng();
          alCambiar([punto.lat, punto.lng]);
        },
      }}
    />
  );
}

// Centra el mapa cuando una busqueda encuentra la direccion.
function VolarA({ centro }: { centro: Posicion }) {
  const map = useMap();
  const primeraVez = useRef(true);
  useEffect(() => {
    if (primeraVez.current) {
      primeraVez.current = false;
      return;
    }
    map.flyTo(centro, 16);
  }, [centro, map]);
  return null;
}

// Direccion y mapa conectados en los dos sentidos con Nominatim (el
// geocodificador gratuito de OpenStreetMap, el mismo proyecto de los mapas):
//  - "Buscar en el mapa": direccion escrita -> coordenadas (geocodificacion)
//  - mover el pin: coordenadas -> direccion (geocodificacion inversa)
// Todo viaja con el formulario como campos normales: direccion, ciudad,
// latitud y longitud. La Server Action no se entera de nada de esto.
function SelectorUbicacion({
  direccionInicial = '',
  ciudadInicial = 'Rosario',
  latitudInicial = -32.9468, // centro de Rosario
  longitudInicial = -60.6393,
}: {
  direccionInicial?: string;
  ciudadInicial?: string;
  latitudInicial?: number;
  longitudInicial?: number;
}) {
  const [direccion, setDireccion] = useState(direccionInicial);
  const [ciudad, setCiudad] = useState(ciudadInicial);
  const [posicion, setPosicion] = useState<Posicion>([
    latitudInicial,
    longitudInicial,
  ]);
  const [centro, setCentro] = useState<Posicion>([
    latitudInicial,
    longitudInicial,
  ]);
  const [buscando, setBuscando] = useState(false);
  const [aviso, setAviso] = useState('');

  // direccion escrita -> pin en el mapa
  const buscarDireccion = async () => {
    if (!direccion.trim()) {
      setAviso('Escribí una dirección para buscar');
      return;
    }
    setBuscando(true);
    setAviso('');
    try {
      const consulta = encodeURIComponent(
        `${direccion}, ${ciudad}, Argentina`
      );
      const respuesta = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${consulta}`
      );
      const datos = await respuesta.json();
      if (datos.length === 0) {
        setAviso('No se encontró esa dirección: marcá el punto a mano.');
      } else {
        const punto: Posicion = [Number(datos[0].lat), Number(datos[0].lon)];
        setPosicion(punto);
        setCentro(punto); // dispara el flyTo
      }
    } catch {
      setAviso('No se pudo consultar OpenStreetMap. Marcá el punto a mano.');
    }
    setBuscando(false);
  };

  // pin movido -> direccion autocompletada
  const moverPin = async (punto: Posicion) => {
    setPosicion(punto);
    setAviso('');
    try {
      const respuesta = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${punto[0]}&lon=${punto[1]}`
      );
      const datos = await respuesta.json();
      const dir = datos.address ?? {};
      const calleYNumero = [dir.road, dir.house_number]
        .filter(Boolean)
        .join(' ');
      if (calleYNumero) setDireccion(calleYNumero);
      if (dir.city || dir.town) setCiudad(dir.city ?? dir.town);
    } catch {
      // sin reverse no pasa nada: queda lo que este escrito
    }
  };

  return (
    <div className='mt-4 mb-4'>
      <div className='grid md:grid-cols-2 gap-8 mb-2'>
        <div className='mb-2'>
          <Label htmlFor='direccion' className='capitalize'>
            Dirección
          </Label>
          <Input
            id='direccion'
            name='direccion'
            type='text'
            value={direccion}
            onChange={(e) => setDireccion(e.target.value)}
            onKeyDown={(e) => {
              // Enter busca en el mapa en lugar de enviar el formulario
              if (e.key === 'Enter') {
                e.preventDefault();
                buscarDireccion();
              }
            }}
            placeholder='Córdoba 1234'
            required
          />
        </div>
        <div className='mb-2'>
          <Label htmlFor='ciudad' className='capitalize'>
            Ciudad
          </Label>
          <Input
            id='ciudad'
            name='ciudad'
            type='text'
            value={ciudad}
            onChange={(e) => setCiudad(e.target.value)}
            required
          />
        </div>
      </div>

      <Button
        type='button'
        variant='outline'
        size='sm'
        onClick={buscarDireccion}
        disabled={buscando}
      >
        {buscando ? 'Buscando…' : '🔍 Buscar en el mapa'}
      </Button>
      {aviso && <p className='text-xs text-destructive mt-2'>{aviso}</p>}

      <p className='text-xs text-muted-foreground mt-3 mb-2'>
        Ajustá el pin hasta la entrada del garaje (clic o arrastrar): la
        dirección se autocompleta.
      </p>
      <div className='rounded-md overflow-hidden border'>
        <MapContainer
          center={[latitudInicial, longitudInicial]}
          zoom={14}
          scrollWheelZoom={false}
          className='h-[300px] w-full z-0'
        >
          <TileLayer
            attribution='&copy; OpenStreetMap contributors'
            url='https://tile.openstreetmap.org/{z}/{x}/{y}.png'
          />
          <MarcadorElegible posicion={posicion} alCambiar={moverPin} />
          <VolarA centro={centro} />
        </MapContainer>
      </div>
      <p className='text-xs text-muted-foreground mt-1'>
        Punto elegido: {posicion[0].toFixed(5)}, {posicion[1].toFixed(5)}
      </p>
      <input type='hidden' name='latitud' value={posicion[0]} />
      <input type='hidden' name='longitud' value={posicion[1]} />
    </div>
  );
}

export default SelectorUbicacion;
