import React from 'react';
import { FaFacebook, FaInstagram, FaLinkedin } from 'react-icons/fa';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import jonasWard from './assets/jonasward.svg';
import lamps from './assets/lamps.webp';
import logo from './assets/logo.webp';

const LINKS = [
  { label: 'LinkedIn', icon: <FaLinkedin />, href: 'https://www.linkedin.com/in/wardjonas/' },
  { label: 'Instagram', icon: <FaInstagram />, href: 'https://www.instagram.com/hybridrationality/' },
  { label: 'Facebook', icon: <FaFacebook />, href: 'https://www.facebook.com/jonasward.vandenbulcke/' },
];

export const LandingPage: React.FC = () => (
  <div className='flex min-h-full flex-col items-center gap-6 px-6 pt-5 pb-6 text-center'>
    <a href='https://jonasward.ch/' title='Website of Jonas Ward' className='self-start transition-opacity hover:opacity-70'>
      <img src={jonasWard} alt='Jonas Ward' className='h-9 w-auto' />
    </a>
    <h1 className='flex flex-col items-center gap-4 text-4xl font-bold'>
      <img src={logo} alt='' className='size-28 rounded-2xl shadow-lg md:size-36' />
      Lucernae Turici
    </h1>
    <p className='max-w-md text-lg'>Design your own architectural lamp, then 3D print it or have it made. From Zürich, with love.</p>
    <Button asChild className='h-11 px-8 text-base'>
      <Link to='/configurator'>Design a lamp</Link>
    </Button>
    <img src={lamps} alt='Three lamps with arched openings, made with the configurator' className='max-h-[50vh] w-full md:max-h-[max(16rem,100vh_-_35.5rem)] max-w-3xl flex-1 object-contain' />
    <footer className='flex flex-col items-center gap-2 text-sm'>
      <div className='flex gap-2'>
        {LINKS.map(({ label, icon, href }) => (
          <Button key={label} asChild variant='ghost' size='icon' className="[&_svg:not([class*='size-'])]:size-5">
            <a href={href} aria-label={label} title={label}>
              {icon}
            </a>
          </Button>
        ))}
      </div>
      &copy; 2024 Jonas Ward, all rights reserved.
    </footer>
  </div>
);
