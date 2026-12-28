import { DenseField, DenseSchema } from 'densing';
import React from 'react';
import { Checkbox } from '@/components/ui/checkbox';
import { getVariantFields, roundTo, switchVariant } from '../../state/fields';
import { getFieldInfo, getVariantInfo, isHidden } from '../../state/lampFields';
import { NumberField } from './helpers/NumberField';
import { OptionSelect } from './helpers/OptionSelect';
import { SliderWrapper } from './helpers/SliderWrapperComponent';

interface IFieldProps {
  schema: DenseSchema;
  field: DenseField;
  value: any;
  onChange: (value: any) => void;
  asSlider: boolean;
  version: number;
  parent?: string;
}

/** Renders the input for a field of the schema, and for all the fields within it */
export const Field: React.FC<IFieldProps> = ({ schema, field, value, onChange, asSlider, version, parent = '' }) => {
  const { label, unit, options } = getFieldInfo(parent, field.name);

  const renderFields = (fields: DenseField[], variant?: string) =>
    fields
      .filter((f) => !isHidden(version, field.name, f.name, variant))
      .map((f) => (
        <Field
          key={f.name}
          schema={schema}
          field={f}
          value={value[f.name]}
          onChange={(v) => onChange({ ...value, [f.name]: v })}
          asSlider={asSlider}
          version={version}
          parent={field.name}
        />
      ));

  switch (field.type) {
    case 'object':
      return <>{renderFields(field.fields)}</>;
    case 'union':
      return (
        <div className='flex flex-col gap-2 not-first:border-t not-first:pt-3'>
          <span className='text-sm font-medium'>{label}</span>
          <OptionSelect
            label={label}
            value={value[field.discriminator] as string}
            options={Object.keys(field.variants).map((name) => {
              const info = getVariantInfo(field.name, name);
              return { value: name, label: <span className='flex items-center gap-2'>{info.icon} {info.label}</span> }; // prettier-ignore
            })}
            onSelect={(variant) => onChange(switchVariant(schema, field, value, variant))}
          />
          {renderFields(getVariantFields(schema, field, value[field.discriminator]), value[field.discriminator])}
        </div>
      );
    case 'bool':
      return (
        <label className='flex cursor-pointer items-center gap-2 text-sm'>
          <Checkbox checked={value} onCheckedChange={(checked) => onChange(checked === true)} />
          {label}
        </label>
      );
    case 'int':
    case 'fixed': {
      if (options)
        return (
          <div className='flex flex-col gap-1 text-sm'>
            {label}
            <OptionSelect label={label} value={value as number} options={options.map((o, i) => ({ value: i, label: o }))} onSelect={onChange} />
          </div>
        );
      const step = field.type === 'fixed' ? field.precision : 1;
      const Input = asSlider ? SliderWrapper : NumberField;
      return <Input label={label} unit={unit} value={value} onChange={(v) => onChange(roundTo(v, step))} min={field.min} max={field.max} step={step} />;
    }
    default:
      return null;
  }
};
