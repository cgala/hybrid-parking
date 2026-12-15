'use client';

import { useFormState } from 'react-dom';
import { useEffect } from 'react';
import { useToast } from '@/hooks/use-toast'

import { actionFunction } from '@/utils/types';

const initialState = {
  message: '',
};

function FormContainer({action, children}:{action:actionFunction, children:React.ReactNode}){
    /*envolveme esta acción: cuando el form se envíe, ejecutala, y lo que devuelva guardámelo en state*/
    const [state, formAction] = useFormState(action, initialState)
    const {toast} = useToast()

    /*Cada vez que state cambie, si trae mensaje, mostralo como toast.*/
    useEffect(()=> {
        if (state.message){
            toast({description:state.message})
        }
    }, [state])
    
    return(
        /*El compuesto dibuja a sus hijos (children) sin saber quiénes son. Eso es Composite*/
        <form action={formAction}>
            {children}
        </form>
    ) 

}
export default FormContainer