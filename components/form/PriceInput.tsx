import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';

type PriceInputProps = {
  defaultValue?: number;
};

function PriceInput({ defaultValue }: PriceInputProps) {
  const name = 'precioPorDia';
  return (
    <div className='mb-2'>
      <Label htmlFor={name}>Precio por día ($)</Label>
      <Input
        id={name}
        name={name}
        type='number'
        min={0}
        step='any'
        defaultValue={defaultValue || 5000}
        required
      />
    </div>
  );
}

export default PriceInput;
