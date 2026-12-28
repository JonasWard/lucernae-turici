import React, { useEffect } from 'react';
import { FaRedo, FaUndo } from 'react-icons/fa';
import { Button } from '@/components/ui/button';

interface IUndoRedoProps {
  undo: () => void;
  redo: () => void;
  canUndo: boolean;
  canRedo: boolean;
}

export const UndoRedo: React.FC<IUndoRedoProps> = ({ undo, redo, canUndo, canRedo }) => {
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      // text fields have their own undo
      if (!(e.ctrlKey || e.metaKey) || e.target instanceof HTMLInputElement) return;
      const isRedo = e.code === 'KeyY' || (e.code === 'KeyZ' && (e.shiftKey || e.altKey));
      if (!isRedo && e.code !== 'KeyZ') return;
      e.preventDefault();
      if (isRedo) redo();
      else undo();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <div className='absolute right-3 bottom-3 flex gap-3 md:right-auto md:left-1/2 md:-translate-x-1/2'>
      <Button variant='outline' size='sm' onClick={undo} disabled={!canUndo}>
        Undo <FaUndo />
      </Button>
      <Button variant='outline' size='sm' onClick={redo} disabled={!canRedo}>
        <FaRedo /> Redo
      </Button>
    </div>
  );
};
