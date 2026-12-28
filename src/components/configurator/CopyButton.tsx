import React, { useState } from 'react';
import { Button } from '@/components/ui/button';

export const CopyButton: React.FC<{ label: string; text: string }> = ({ label, text }) => {
  const [result, setResult] = useState<{ text: string; message: string } | null>(null);
  const copy = () =>
    navigator.clipboard.writeText(text).then(
      () => setResult({ text, message: 'Copied' }),
      () => setResult({ text, message: 'Copying is not allowed here' })
    );

  return (
    <Button variant='outline' size='sm' onClick={copy}>
      <span aria-live='polite'>{result?.text === text ? result.message : label}</span>
    </Button>
  );
};
