import { FloatDescriptionWithValueType } from '../../../../urlAsState/types/dataEntry';
import { IconRenderer } from '../IconRenderer';
import React from 'react';
import { SliderWrapper } from '../../helpers/SliderWrapperComponent';
import { NumberField } from '../../helpers/NumberField';

export interface IFloatDataEntryRendererProps {
  float: FloatDescriptionWithValueType;
  onChange: (newValue: FloatDescriptionWithValueType) => void;
  customMin?: number;
  customMax?: number;
  asSlider?: boolean;
}

export const FloatDataEntryRenderer: React.FC<IFloatDataEntryRendererProps> = ({ asSlider, float, onChange, customMax, customMin }) =>
  asSlider ? (
    <SliderWrapper
      icon={<IconRenderer name={float.name} type={float.type} size={20} />}
      label={float.name}
      step={10 ** -float.precision}
      value={float.value}
      onChange={(value) => onChange({ ...float, value })}
      min={customMin ?? float.min}
      max={customMax ?? float.max}
      precision={float.precision}
    />
  ) : (
    <NumberField
      icon={<IconRenderer name={float.name} type={float.type} size={20} />}
      label={float.name}
      step={10 ** -float.precision}
      value={float.value}
      onChange={(value) => onChange({ ...float, value })}
      min={customMin ?? float.min}
      max={customMax ?? float.max}
      precision={float.precision}
    />
  );
