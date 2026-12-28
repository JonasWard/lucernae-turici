import React, { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import logo from '../../assets/logo.svg';

export const HEADER_HEIGHT = 56;

export const Header: React.FC<{ children: ReactNode }> = ({ children }) => (
  <header
    style={{ height: HEADER_HEIGHT }}
    className='fixed inset-x-0 top-0 z-40 flex items-center justify-between gap-2 border-b bg-background/90 px-3 backdrop-blur-sm'
  >
    <Link to='/' aria-label='Lucernae Turici, back to the start page' title='Back to the start page' className='flex shrink-0 items-center gap-2 font-semibold'>
      <img src={logo} alt='' className='size-8' />
      <span className='hidden md:inline'>Lucernae Turici</span>
    </Link>
    <nav aria-label='Lamp' className='flex items-center gap-1'>
      {children}
    </nav>
  </header>
);
