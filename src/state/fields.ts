import { DenseField, DenseSchema, ObjectField, UnionField } from 'densing';

type Data = Record<string, any>;

export const getVariantFields = (schema: DenseSchema, field: UnionField, variant: string): DenseField[] =>
  (schema.templates?.[field.variants[variant]] as ObjectField).fields;

/** The names of the variants of the union at a path like "heights.method" */
export const variantNamesOf = (schema: DenseSchema, path: string): string[] => {
  const field = path.split('.').reduce<DenseField | DenseSchema | undefined>((parent, name) => (parent as ObjectField)?.fields.find((f) => f.name === name), schema);
  return Object.keys((field as UnionField).variants);
};

/** Creates the value for a field, with a method that gives the value of the fields with a range */
const createValue = (schema: DenseSchema, field: DenseField, getLeaf: (field: DenseField) => any, getVariant: (field: UnionField) => string): any => {
  const createObject = (fields: DenseField[]): Data => Object.fromEntries(fields.map((f) => [f.name, createValue(schema, f, getLeaf, getVariant)]));
  if (field.type === 'object') return createObject(field.fields);
  if (field.type !== 'union') return getLeaf(field);
  const variant = getVariant(field);
  return { [field.discriminator]: variant, ...createObject(getVariantFields(schema, field, variant)) };
};

/** Switches to another variant, the values that also exist in the new one are kept as far as its ranges allow it */
export const switchVariant = (schema: DenseSchema, field: UnionField, data: Data, variant: string): Data =>
  createValue(
    schema,
    field,
    (f) => {
      const value = data[f.name];
      if (value === undefined) return (f as { defaultValue: any }).defaultValue;
      return f.type === 'int' || f.type === 'fixed' ? Math.min(Math.max(value, f.min), f.max) : value;
    },
    () => variant
  );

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

/** Goes through all the possible values of all the fields, for t from 0 to 1 */
export const morph = (schema: DenseSchema, version: number, t: number): Data => {
  const wave = Math.cos(t * 2 * Math.PI) / 2 + 0.5;
  const getLeaf = (field: DenseField) => {
    if (field.name === 'version') return version;
    if (field.type === 'bool') return t >= 0.5;
    if (field.type === 'int') return field.min + Math.min(Math.floor(wave * (field.max - field.min + 1)), field.max - field.min);
    if (field.type === 'fixed') return roundTo(field.min + wave * (field.max - field.min), field.precision);
  };
  const getVariant = ({ variants }: UnionField) => {
    const names = Object.keys(variants);
    return names[Math.min(Math.floor(t * names.length), names.length - 1)];
  };
  return Object.fromEntries(schema.fields.map((field) => [field.name, createValue(schema, field, getLeaf, getVariant)]));
};

export const getDigits = (precision: number) => Math.max(Math.round(-Math.log10(precision)), 0);
export const roundTo = (value: number, precision: number) => Number(value.toFixed(getDigits(precision)));
