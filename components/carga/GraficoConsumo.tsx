'use client';

// Recharts dibuja con el DOM del navegador: por eso es un Client Component.
// El servidor consulta a Tuya y le pasa los datos ya listos por props.
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

type Punto = { etiqueta: string; kwh: number };

function GraficoConsumo({ titulo, datos }: { titulo: string; datos: Punto[] }) {
  if (datos.length === 0) return null;

  return (
    <div className='mt-6'>
      <h3 className='text-sm font-semibold mb-2'>{titulo}</h3>
      <ResponsiveContainer width='100%' height={220}>
        <BarChart data={datos}>
          <CartesianGrid strokeDasharray='3 3' vertical={false} />
          <XAxis dataKey='etiqueta' fontSize={11} tickLine={false} />
          <YAxis fontSize={11} tickLine={false} axisLine={false} width={42} />
          <Tooltip
            formatter={(valor: number) => [`${valor} kWh`, 'consumo']}
            labelStyle={{ color: 'black' }}
          />
          <Bar dataKey='kwh' fill='hsl(142 72% 35%)' radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export default GraficoConsumo;
