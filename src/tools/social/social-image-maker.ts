import type { ToolMount } from '../types';
import { mountEditor } from './_editor';

const mount: ToolMount = (root, ctx) => {
  mountEditor(root, { ctx, slug: 'social-image', template: 'headline' });
};

export default mount;
