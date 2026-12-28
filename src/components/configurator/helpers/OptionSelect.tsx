import React, { ReactNode } from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface IOptionSelectProps<T extends string | number> {
  label: string;
  value: T;
  options: { value: T; label: ReactNode }[];
  onSelect: (value: T) => void;
}

// radix selects only handle strings, this maps them back to the original (enum) values
export const OptionSelect = <T extends string | number>({ label, value, options, onSelect }: IOptionSelectProps<T>) => (
  <Select
    value={String(value)}
    onValueChange={(s) => {
      const option = options.find((o) => String(o.value) === s);
      if (option) onSelect(option.value);
    }}
  >
    <SelectTrigger aria-label={label}>
      <SelectValue />
    </SelectTrigger>
    <SelectContent>
      {options.map((o) => (
        <SelectItem key={o.value} value={String(o.value)}>
          {o.label}
        </SelectItem>
      ))}
    </SelectContent>
  </Select>
);
