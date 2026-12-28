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
    <>
      <Button variant='ghost' size='sm' className='max-md:h-9' aria-label='Undo' title='Undo' onClick={undo} disabled={!canUndo}>
        <FaUndo /> <span className='hidden md:inline'>Undo</span>
      </Button>
      <Button variant='ghost' size='sm' className='max-md:h-9' aria-label='Redo' title='Redo' onClick={redo} disabled={!canRedo}>
        <FaRedo /> <span className='hidden md:inline'>Redo</span>
      </Button>
    </>
  );
};
