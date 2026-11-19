import FormContainer from '@/components/form/FormContainer';
import FormInput from '@/components/form/FormInput';
import PriceInput from '@/components/form/PriceInput';
import TextAreaInput from '@/components/form/TextAreaInput';
import CheckboxInput from '@/components/form/CheckboxInput';
import SelectInput from '@/components/form/SelectInput';
import { SubmitButton } from '@/components/form/Buttons';
import {
  actualizarGaraje,
  obtenerGarajeDelPropietario,
} from '@/utils/actions/garaje';
import { categorias, zonas, nivelesCarga } from '@/utils/listas';
import { redirect } from 'next/navigation';

async function EditarGarajePage({ params }: { params: { id: string } }) {
  const garaje = await obtenerGarajeDelPropietario(params.id);
  if (!garaje) redirect('/mis-garajes');

  return (
    <section>
      <h1 className='text-2xl font-semibold mb-8 capitalize'>Editar garaje</h1>
      <div className='border p-8 rounded-md'>
        <FormContainer action={actualizarGaraje}>
          {/* viaja oculto para que la acción sepa qué garaje actualizar */}
          <input type='hidden' name='id' value={garaje.id} />

          <div className='grid md:grid-cols-2 gap-8 mb-4'>
            <FormInput
              type='text'
              name='nombre'
              label='Nombre'
              defaultValue={garaje.nombre}
            />
            <PriceInput defaultValue={Number(garaje.precioPorDia)} />
            <SelectInput
              name='categoria'
              labelText='Categoría'
              opciones={categorias}
              defaultValue={garaje.categoria}
            />
            <SelectInput
              name='zona'
              labelText='Zona'
              opciones={zonas}
              defaultValue={garaje.zona}
            />
          </div>

          <TextAreaInput
            name='descripcion'
            labelText='Descripción (10 a 1000 palabras)'
            defaultValue={garaje.descripcion}
          />

          <div className='grid md:grid-cols-2 gap-8 mt-4 mb-4'>
            <FormInput
              type='text'
              name='direccion'
              label='Dirección'
              defaultValue={garaje.direccion}
            />
            <FormInput
              type='text'
              name='ciudad'
              label='Ciudad'
              defaultValue={garaje.ciudad}
            />
            <FormInput
              type='text'
              name='latitud'
              label='Latitud'
              defaultValue={String(garaje.latitud)}
            />
            <FormInput
              type='text'
              name='longitud'
              label='Longitud'
              defaultValue={String(garaje.longitud)}
            />
          </div>

          <h3 className='text-lg font-medium mb-4 mt-8'>Dimensiones (metros)</h3>
          <div className='grid md:grid-cols-3 gap-8 mb-4'>
            <FormInput
              type='text'
              name='ancho'
              label='Ancho'
              defaultValue={garaje.ancho.toString()}
            />
            <FormInput
              type='text'
              name='largo'
              label='Largo'
              defaultValue={garaje.largo.toString()}
            />
            <FormInput
              type='text'
              name='alto'
              label='Alto'
              defaultValue={garaje.alto.toString()}
            />
          </div>

          <div className='grid md:grid-cols-2 gap-8 mb-8 items-center'>
            <CheckboxInput
              name='techado'
              label='Techado'
              defaultChecked={garaje.techado}
            />
          </div>

          <div className='border rounded-md p-6 mb-8 border-primary/40 bg-primary/5'>
            <h3 className='text-lg font-medium mb-4'>⚡ Carga eléctrica</h3>
            <div className='grid md:grid-cols-2 gap-8 items-center'>
              <CheckboxInput
                name='conCarga'
                label='Ofrece carga eléctrica'
                defaultChecked={garaje.conCarga}
              />
              <SelectInput
                name='nivelCarga'
                labelText='Nivel de carga'
                opciones={nivelesCarga}
                defaultValue={garaje.nivelCarga ?? undefined}
              />
            </div>
          </div>

          <SubmitButton text='Guardar cambios' className='mt-4 w-64' />
        </FormContainer>
      </div>
    </section>
  );
}

export default EditarGarajePage;
