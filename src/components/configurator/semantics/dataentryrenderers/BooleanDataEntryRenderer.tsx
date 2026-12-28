import { BooleanDescriptionWithValueType } from '../../../../urlAsState/types/dataEntry';
import { IconRenderer } from '../IconRenderer';
import React from 'react';
import { Checkbox } from '@/components/ui/checkbox';

export interface IBooleanDataEntryRendererProps {
  bool: BooleanDescriptionWithValueType;
  onChange: (newValue: BooleanDescriptionWithValueType) => void;
}

export const BooleanDataEntryRenderer: React.FC<IBooleanDataEntryRendererProps> = ({ bool, onChange }) => (
  <div className='flex items-center gap-2'>
    <Checkbox aria-label={bool.name} checked={bool.value} onCheckedChange={() => onChange({ ...bool, value: !bool.value })} />
    <IconRenderer name={bool.name} type={bool.type} size={20} />
  </div>
);
