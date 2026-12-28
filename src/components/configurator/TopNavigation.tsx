import React, { useEffect, useState } from 'react';
import { FaArrowLeft, FaShare, FaShoppingCart } from 'react-icons/fa';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Email } from '../Email';
import { useNavigate } from 'react-router-dom';

interface ITopNavigationProps {
  activeName: string;
  setActiveName: (name: string) => void;
}

const NAMED_KEY_NAME = 'user_name';
const USER_PHONE_NUMBER = 'user_number';

const getStoredInfo = () => [localStorage.getItem(NAMED_KEY_NAME), localStorage.getItem(USER_PHONE_NUMBER)];

export const TopNavigation: React.FC<ITopNavigationProps> = ({ activeName, setActiveName }) => {
  const [userName, setUserName] = useState(getStoredInfo()[0]);
  const [userNumber, setUserNumber] = useState(getStoredInfo()[1]);

  const navigate = useNavigate();

  useEffect(() => {
    if (userName) localStorage.setItem(NAMED_KEY_NAME, userName);
    else localStorage.removeItem(NAMED_KEY_NAME);
    if (userNumber) localStorage.setItem(USER_PHONE_NUMBER, userNumber);
    else localStorage.removeItem(USER_PHONE_NUMBER);
  }, [userName, userNumber]);

  return (
    <div
      style={{
        position: 'absolute',
        top: 20,
        width: 190,
        display: 'flex',
        justifyContent: 'space-between',
        left: 'calc(50vw - 95px)',
        right: 'calc(50vw - 95px)',
      }}
    >
      <Button variant='outline' size='sm' onClick={() => navigate('/')}>
        <FaArrowLeft /> Back
      </Button>
      <Popover open={activeName === 'share'} onOpenChange={(b: boolean) => (b ? setActiveName('share') : setActiveName(''))}>
        <PopoverTrigger asChild>
          <Button variant='outline' size='sm' aria-label='Share'>
            <FaShare />
          </Button>
        </PopoverTrigger>
        <PopoverContent className='w-auto text-sm font-semibold'>Share</PopoverContent>
      </Popover>
      <Popover open={activeName === 'order'} onOpenChange={(b: boolean) => (b ? setActiveName('order') : setActiveName(''))}>
        <PopoverTrigger asChild>
          <Button variant='outline' size='sm' aria-label='Order'>
            <FaShoppingCart />
          </Button>
        </PopoverTrigger>
        <PopoverContent className='flex w-60 flex-col gap-2'>
          <span className='text-sm font-semibold'>Order</span>
          <Input value={userName ?? ''} onChange={(e) => setUserName(e.target.value)} placeholder='Name' aria-label='Name' aria-invalid={!userName} />
          <Input value={userNumber ?? ''} onChange={(e) => setUserNumber(e.target.value)} placeholder='Phone Number' aria-label='Phone Number' />
          <Email name={userName ?? undefined} phoneNumber={userNumber ?? undefined} />
        </PopoverContent>
      </Popover>
    </div>
  );
};
