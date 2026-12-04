import { unitTool } from '../../lib/factories';

export default unitTool({
  units: [
    { id: 'mm', label: 'Millimetres (mm)', factor: 0.001 },
    { id: 'cm', label: 'Centimetres (cm)', factor: 0.01 },
    { id: 'm', label: 'Metres (m)', factor: 1 },
    { id: 'km', label: 'Kilometres (km)', factor: 1000 },
    { id: 'in', label: 'Inches (in)', factor: 0.0254 },
    { id: 'ft', label: 'Feet (ft)', factor: 0.3048 },
    { id: 'yd', label: 'Yards (yd)', factor: 0.9144 },
    { id: 'mi', label: 'Miles (mi)', factor: 1609.344 },
    { id: 'nmi', label: 'Nautical miles (nmi)', factor: 1852 },
    { id: 'um', label: 'Micrometres (µm)', factor: 1e-6 },
  ],
  from: 'cm',
  to: 'in',
});
