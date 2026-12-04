import { defineTools } from '../define';

export default defineTools('files', [
  {
    slug: 'file-hash',
    name: 'File Hash / Checksum',
    description: 'Calculate SHA-256, SHA-1, SHA-512 and MD5 checksums of any file and verify downloads.',
    icon: 'hash',
    accepts: ['any'],
    also: ['security', 'developer'],
    keywords: ['checksum', 'sha256', 'md5', 'verify download', 'integrity'],
  },
]);
