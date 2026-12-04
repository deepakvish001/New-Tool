// Example of a module that implements several tools (meta.module = 'case').
import { textTool, tools } from '../../lib/factories';

export default tools({
  uppercase: textTool({ transform: (s) => s.toUpperCase(), sample: 'Hello world, this is ToolNest.', swap: true }),
  lowercase: textTool({ transform: (s) => s.toLowerCase(), sample: 'HELLO WORLD, THIS IS TOOLNEST.', swap: true }),
});
