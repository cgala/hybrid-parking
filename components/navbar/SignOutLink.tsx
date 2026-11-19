'use client'

import { SignOutButton } from '@clerk/nextjs';
import { useToast } from '@/hooks/use-toast'

function SignOutLink() {
  const {toast} = useToast()
  const handleLogout = () => {
    toast({ description: 'Cerraste Sesion'})}

  return (
      <SignOutButton redirectUrl='/'>
        <button className='w-full text-left' onClick={handleLogout}>
          Cerrar Sesion
        </button>
      </SignOutButton>
  )
}

export default SignOutLink
