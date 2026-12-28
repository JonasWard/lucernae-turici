import { PlusIcon, Trash2Icon } from 'lucide-react';
import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { getLamps, StoredLamp } from '../../state/lampList';

interface ILampListProps {
  activeId: string;
  open: (lamp: StoredLamp) => void;
  create: () => void;
  remove: (id: string) => void;
}

const formatDate = (time: number) => new Date(time).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });

/** All the lamps that were made in this browser */
export const LampList: React.FC<ILampListProps> = ({ activeId, open, create, remove }) => {
  const [lamps, setLamps] = useState<StoredLamp[]>(getLamps);

  return (
    <>
      <Button size='sm' onClick={create}>
        <PlusIcon /> New lamp
      </Button>
      {lamps.length ? null : <p className='text-sm text-muted-foreground'>Lamps that you change show up here, with their undo steps.</p>}
      <ul className='flex flex-col gap-1'>
        {lamps.map((lamp) => (
          <li key={lamp.id} className='flex items-center gap-1'>
            <button
              type='button'
              aria-current={lamp.id === activeId}
              className='flex min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-md border border-transparent p-1 text-left text-sm hover:bg-accent aria-[current=true]:border-primary'
              onClick={() => open(lamp)}
            >
              {lamp.picture ? <img src={lamp.picture} alt='' className='size-12' /> : <span className='size-12 rounded bg-muted' />}
              <span>
                {formatDate(lamp.editedAt)}
                <span className='block text-xs text-muted-foreground'>
                  {lamp.id === activeId ? 'Open now' : lamp.past.length === 1 ? '1 undo step' : `${lamp.past.length} undo steps`}
                </span>
              </span>
            </button>
            <Button
              variant='ghost'
              size='icon'
              aria-label={`Delete lamp of ${formatDate(lamp.editedAt)}`}
              title='Delete'
              onClick={() => {
                remove(lamp.id);
                setLamps(getLamps());
              }}
            >
              <Trash2Icon />
            </Button>
          </li>
        ))}
      </ul>
    </>
  );
};
