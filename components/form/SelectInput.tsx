'use client';

import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

type Opcion = { value: string; label: string };

type SelectInputProps = {
  name: string;
  labelText?: string;
  opciones: (string | Opcion)[];
  defaultValue?: string;
};

function SelectInput({ name, labelText, opciones, defaultValue }: SelectInputProps) {
  const normalizadas: Opcion[] = opciones.map((o) =>
    typeof o === 'string' ? { value: o, label: o } : o
  );
  return (
    <div className='mb-2'>
      <Label htmlFor={name} className='capitalize'>
        {labelText || name}
      </Label>
      <Select name={name} defaultValue={defaultValue || normalizadas[0].value} required>
        <SelectTrigger id={name}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {normalizadas.map((opcion) => (
            <SelectItem key={opcion.value} value={opcion.value}>
              {opcion.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

export default SelectInput;
