/** Single-category unit converters (weight, temperature, speed, area, volume, data). */
import { unitTool } from '../../lib/factories';
import { MASS, TEMPERATURE, SPEED, AREA, VOLUME, DATA, type UnitCategory } from './_units';

const conv = (c: UnitCategory, o: { from?: string; to?: string; value?: number; precision?: number } = {}) =>
  unitTool({ units: c.units, from: o.from ?? c.from, to: o.to ?? c.to, value: o.value ?? c.value ?? 1, precision: o.precision });

export default {
  'weight-converter': conv(MASS),
  'temperature-converter': conv(TEMPERATURE, { precision: 4 }),
  'speed-converter': conv(SPEED),
  'area-converter': conv(AREA),
  'volume-converter': conv(VOLUME),
  'bytes-converter': conv(DATA, { from: 'GB', to: 'GiB', value: 500 }),
};
