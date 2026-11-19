import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';

function ImageInput() {
  const name = 'imagen';
  return (
    <div className='mb-2'>
      <Label htmlFor={name}>Foto</Label>
      <Input
        id={name}
        name={name}
        type='file'
        required
        accept='image/*'
        className='max-w-xs'
      />
    </div>
  );
}

export default ImageInput;
