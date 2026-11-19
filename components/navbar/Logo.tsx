import Link from 'next/link';
import Image from 'next/image';

function Logo() {
  return (
    <Link href='/' className='flex items-center gap-2'>
      <Image
        src='/logo-hybrid-parking.svg'
        alt='Hybrid Parking'
        width={40}
        height={40}
        priority
      />
      <span className='hidden text-xl font-bold text-primary lg:inline'>
        Hybrid Parking
      </span>
    </Link>
  );
}

export default Logo;
