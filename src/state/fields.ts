import { DenseField, DenseSchema, ObjectField, UnionField } from 'densing';

type Data = Record<string, any>;

export const getVariantFields = (schema: DenseSchema, field: UnionField, variant: string): DenseField[] =>
  (schema.templates?.[field.variants[variant]] as ObjectField).fields;

/** Rounds the values to what the fields can hold, and drops everything that isn't a field */
export const fitToFields = (schema: DenseSchema, fields: DenseField[], data: Data): Data =>
  Object.fromEntries(
    fields.map((field) => {
      const value = data[field.name];
      if (field.type === 'object') return [field.name, fitToFields(schema, field.fields, value)];
      if (field.type === 'union') {
        const variant = value[field.discriminator];
        return [field.name, { [field.discriminator]: variant, ...fitToFields(schema, getVariantFields(schema, field, variant), value) }];
      }
      if (field.type !== 'int' && field.type !== 'fixed') return [field.name, value];
      const step = field.type === 'fixed' ? field.precision : 1;
      return [field.name, roundTo(Math.min(Math.max(Math.round(value / step) * step, field.min), field.max), step)];
    })
  );

/** Switches to another variant, the values that also exist in the new one are kept as far as its ranges allow it */
export const switchVariant = (schema: DenseSchema, field: UnionField, data: Data, variant: string): Data => {
  const fields = getVariantFields(schema, field, variant);
  const defaults = Object.fromEntries(fields.map((f) => [f.name, 'defaultValue' in f ? f.defaultValue : undefined]));
  return { [field.discriminator]: variant, ...fitToFields(schema, fields, { ...defaults, ...data }) };
};

// steps like 0.5 and 0.05 need as many digits as 0.1 and 0.01
export const getDigits = (precision: number) => Math.max(Math.ceil(-Math.log10(precision) - 1e-9), 0);
export const roundTo = (value: number, precision: number) => Number(value.toFixed(getDigits(precision)));
