import dynamic from 'next/dynamic';

// Leaflet toca window: solo puede renderizarse en el navegador (ssr: false)
const SelectorUbicacion = dynamic(
  () => import('@/components/garaje/SelectorUbicacion'),
  {
    ssr: false,
    loading: () => (
      <div className='h-[300px] w-full rounded-md border bg-muted animate-pulse mt-4 mb-4' />
    ),
  }
);
import FormContainer from '@/components/form/FormContainer';
import FormInput from '@/components/form/FormInput';
import PriceInput from '@/components/form/PriceInput';
import TextAreaInput from '@/components/form/TextAreaInput';
import ImageInput from '@/components/form/ImageInput';
import CheckboxInput from '@/components/form/CheckboxInput';
import SelectInput from '@/components/form/SelectInput';
import { SubmitButton } from '@/components/form/Buttons';
import { crearGaraje } from '@/utils/actions/garaje';
import { categorias, zonas, nivelesCarga } from '@/utils/listas';

function PublicarGarajePage() {
  return (
    <section>
      <h1 className='text-2xl font-semibold mb-8 capitalize'>Publicar garaje</h1>
      <div className='border p-8 rounded-md'>
        <FormContainer action={crearGaraje}>
          <div className='grid md:grid-cols-2 gap-8 mb-4'>
            <FormInput type='text' name='nombre' label='Nombre' />
            <PriceInput />
            <SelectInput name='categoria' labelText='Categoría' opciones={categorias} />
            <SelectInput name='zona' labelText='Zona' opciones={zonas} />
          </div>

          <TextAreaInput
            name='descripcion'
            labelText='Descripción (10 a 1000 palabras)'
          />

          <SelectorUbicacion />

          <h3 className='text-lg font-medium mb-4 mt-8'>Dimensiones (metros)</h3>
          <div className='grid md:grid-cols-3 gap-8 mb-4'>
            <FormInput type='text' name='ancho' label='Ancho' defaultValue='2.50' />
            <FormInput type='text' name='largo' label='Largo' defaultValue='5.00' />
            <FormInput type='text' name='alto' label='Alto' defaultValue='2.20' />
          </div>

          <div className='grid md:grid-cols-2 gap-8 mb-8 items-center'>
            <ImageInput />
            <CheckboxInput name='techado' label='Techado' defaultChecked />
          </div>

          {/* Carga eléctrica (el medidor Tuya se vincula en el paso 4, UC-T1) */}
          <div className='border rounded-md p-6 mb-8 border-primary/40 bg-primary/5'>
            <h3 className='text-lg font-medium mb-1'>⚡ Garaje con carga eléctrica</h3>
            <p className='text-sm text-muted-foreground mb-4'>
              Podés cobrar más y la energía se liquida según el consumo medido.
            </p>
            <div className='grid md:grid-cols-2 gap-8 items-center'>
              <CheckboxInput name='conCarga' label='Ofrece carga eléctrica' />
              <SelectInput
                name='nivelCarga'
                labelText='Nivel de carga'
                opciones={nivelesCarga}
              />
            </div>
          </div>

          <SubmitButton text='Publicar garaje' className='mt-4 w-64' />
        </FormContainer>
      </div>
    </section>
  );
}

export default PublicarGarajePage;
