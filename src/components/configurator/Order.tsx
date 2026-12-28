import React, { useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Lamp } from '../../geometry/lamp';
import { getLampSize } from '../lampGeometry';
import { CopyButton } from './CopyButton';

const ADDRESS = 'jonas.vandenbulcke@gmail.com';

const useStoredText = (key: string) => {
  const [text, setText] = useState<string>(() => localStorage.getItem(key) ?? '');
  useEffect(() => localStorage.setItem(key, text), [text]);
  return [text, setText] as const;
};

const createMessage = (url: string, size: string, name: string, phoneNumber: string) => `Hi there Jonas!

I would be interested in ordering one of your lamps!
Specifically the following configuration:

${url}
Size: ${size}

Could you please provide me with a quote?
You can reach me at this e-mail address.${phoneNumber ? `\nOr you can also reach me at this phone number: ${phoneNumber}` : ''}

All the best,
${name}`;

export const Order: React.FC<{ lamp: Lamp; url: string }> = ({ lamp, url }) => {
  const [name, setName] = useStoredText('user_name');
  const [phoneNumber, setPhoneNumber] = useStoredText('user_number');
  const size = useMemo(() => getLampSize(lamp), [lamp]);
  const message = createMessage(url, size, name, phoneNumber);

  return (
    <>
      <p className='text-sm text-muted-foreground'>Your lamp is {size}. Ask for a quote by e-mail.</p>
      <Input value={name} onChange={(e) => setName(e.target.value)} placeholder='Name' aria-label='Name' autoComplete='name' />
      <Input
        value={phoneNumber}
        onChange={(e) => setPhoneNumber(e.target.value)}
        placeholder='Phone number (optional)'
        aria-label='Phone number'
        type='tel'
        autoComplete='tel'
      />
      <Button
        size='sm'
        disabled={!name}
        onClick={() => {
          window.location.href = `mailto:${ADDRESS}?subject=${encodeURIComponent(`Lamp order by ${name}`)}&body=${encodeURIComponent(message)}`;
        }}
      >
        Order via e-mail
      </Button>
      <CopyButton label='Copy order text' text={`To: ${ADDRESS}\n\n${message}`} />
      {name ? null : <p className='text-xs text-muted-foreground'>Fill in your name to order.</p>}
    </>
  );
};
