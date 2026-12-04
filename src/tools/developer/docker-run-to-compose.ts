// Convert docker run commands to a docker-compose.yml.
import { textTool } from '../../lib/factories';
import { h, notice } from '../../lib/ui';
import { shellSplit } from './_shell';
import './_dev';

interface Service {
  name: string;
  image: string;
  command: string[];
  props: Record<string, any>;
  notes: string[];
}

const BOOL_FLAGS: Record<string, string> = {
  '--privileged': 'privileged',
  '--init': 'init',
  '--read-only': 'read_only',
  '--tty': 'tty',
  '-t': 'tty',
  '--interactive': 'stdin_open',
  '-i': 'stdin_open',
};
const IGNORED_BOOL = new Set(['-d', '--detach', '--rm', '-P', '--publish-all', '--sig-proxy', '--no-healthcheck', '--quiet', '-q', '--disable-content-trust']);
// Options that take a value: [compose key, kind]
const VALUE_FLAGS: Record<string, [string, 'list' | 'scalar' | 'map' | 'special']> = {
  '--name': ['container_name', 'special'],
  '-p': ['ports', 'list'],
  '--publish': ['ports', 'list'],
  '-v': ['volumes', 'list'],
  '--volume': ['volumes', 'list'],
  '--mount': ['volumes', 'special'],
  '-e': ['environment', 'special'],
  '--env': ['environment', 'special'],
  '--env-file': ['env_file', 'list'],
  '--restart': ['restart', 'scalar'],
  '--network': ['networks', 'special'],
  '--net': ['networks', 'special'],
  '--network-alias': ['network_alias', 'special'],
  '-w': ['working_dir', 'scalar'],
  '--workdir': ['working_dir', 'scalar'],
  '-u': ['user', 'scalar'],
  '--user': ['user', 'scalar'],
  '--entrypoint': ['entrypoint', 'special'],
  '-h': ['hostname', 'scalar'],
  '--hostname': ['hostname', 'scalar'],
  '-l': ['labels', 'map'],
  '--label': ['labels', 'map'],
  '--cap-add': ['cap_add', 'list'],
  '--cap-drop': ['cap_drop', 'list'],
  '--device': ['devices', 'list'],
  '--dns': ['dns', 'list'],
  '--dns-search': ['dns_search', 'list'],
  '--add-host': ['extra_hosts', 'list'],
  '--tmpfs': ['tmpfs', 'list'],
  '--ulimit': ['ulimits', 'special'],
  '-m': ['mem_limit', 'scalar'],
  '--memory': ['mem_limit', 'scalar'],
  '--memory-reservation': ['mem_reservation', 'scalar'],
  '--cpus': ['cpus', 'scalar'],
  '--cpu-shares': ['cpu_shares', 'scalar'],
  '--shm-size': ['shm_size', 'scalar'],
  '--expose': ['expose', 'list'],
  '--pid': ['pid', 'scalar'],
  '--ipc': ['ipc', 'scalar'],
  '--platform': ['platform', 'scalar'],
  '--pull': ['pull_policy', 'scalar'],
  '--security-opt': ['security_opt', 'list'],
  '--sysctl': ['sysctls', 'map'],
  '--stop-signal': ['stop_signal', 'scalar'],
  '--stop-timeout': ['stop_grace_period', 'special'],
  '--log-driver': ['logging', 'special'],
  '--log-opt': ['logging', 'special'],
  '--health-cmd': ['healthcheck', 'special'],
  '--health-interval': ['healthcheck', 'special'],
  '--health-timeout': ['healthcheck', 'special'],
  '--health-retries': ['healthcheck', 'special'],
  '--health-start-period': ['healthcheck', 'special'],
  '--gpus': ['deploy', 'special'],
  '--link': ['links', 'list'],
  '--group-add': ['group_add', 'list'],
  '--runtime': ['runtime', 'scalar'],
  '--userns': ['userns_mode', 'scalar'],
  '--cgroup-parent': ['cgroup_parent', 'scalar'],
  '--mac-address': ['mac_address', 'scalar'],
  '--oom-score-adj': ['oom_score_adj', 'scalar'],
  '--pids-limit': ['pids_limit', 'scalar'],
};

function parseRun(args: string[]): Service {
  const s: Service = { name: '', image: '', command: [], props: {}, notes: [] };
  let i = 0;
  while (i < args.length && !(args[i] === 'run' || args[i] === 'create')) i++;
  i++;
  const push = (k: string, v: any) => (s.props[k] ??= []).push(v);
  for (; i < args.length; i++) {
    let a = args[i];
    if (!a.startsWith('-') || a === '-') {
      s.image = a;
      s.command = args.slice(i + 1);
      break;
    }
    let val: string | undefined;
    if (a.startsWith('--') && a.includes('=')) {
      val = a.slice(a.indexOf('=') + 1);
      a = a.slice(0, a.indexOf('='));
    } else if (/^-[a-zA-Z]{2,}$/.test(a)) {
      // Combined short flags like -it or -dit; a value flag may be last (-ep 80).
      const chars = a.slice(1).split('');
      let consumed = false;
      for (const ch of chars) {
        const f = '-' + ch;
        if (BOOL_FLAGS[f]) s.props[BOOL_FLAGS[f]] = true;
        else if (IGNORED_BOOL.has(f)) {
          if (f === '-P') s.notes.push('-P (publish all exposed ports) has no compose equivalent; list ports explicitly.');
        } else if (VALUE_FLAGS[f] && ch === chars[chars.length - 1]) {
          a = f;
          consumed = true;
        } else s.notes.push(`Unknown flag ${f} was ignored.`);
      }
      if (!consumed) continue;
    } else if (/^-[a-zA-Z].+/.test(a) && VALUE_FLAGS[a.slice(0, 2)] && !a.startsWith('--')) {
      val = a.slice(2);
      a = a.slice(0, 2);
    }
    if (BOOL_FLAGS[a]) {
      s.props[BOOL_FLAGS[a]] = true;
      continue;
    }
    if (IGNORED_BOOL.has(a)) {
      if (a === '--rm') s.notes.push('--rm has no compose equivalent (use docker compose run --rm for one-off containers).');
      continue;
    }
    const spec = VALUE_FLAGS[a];
    if (!spec) {
      s.notes.push(`Unsupported option ${a} was ignored.`);
      if (val === undefined && args[i + 1] && !args[i + 1].startsWith('-') && i + 2 < args.length) i++;
      continue;
    }
    if (val === undefined) val = args[++i];
    if (val === undefined) {
      s.notes.push(`${a} is missing its value.`);
      continue;
    }
    const [key, kind] = spec;
    if (kind === 'list') push(key, val);
    else if (kind === 'scalar') s.props[key] = val;
    else if (kind === 'map') {
      const eq = val.indexOf('=');
      (s.props[key] ??= {})[eq < 0 ? val : val.slice(0, eq)] = eq < 0 ? '' : val.slice(eq + 1);
    } else {
      switch (a) {
        case '--name':
          s.name = val;
          s.props.container_name = val;
          break;
        case '-e':
        case '--env': {
          const eq = val.indexOf('=');
          (s.props.environment ??= {})[eq < 0 ? val : val.slice(0, eq)] = eq < 0 ? null : val.slice(eq + 1);
          break;
        }
        case '--network':
        case '--net':
          if (['host', 'none', 'bridge'].includes(val) || val.startsWith('container:')) s.props.network_mode = val;
          else push('networks', val);
          break;
        case '--network-alias':
          push('__aliases', val);
          break;
        case '--entrypoint':
          s.props.entrypoint = val;
          break;
        case '--mount': {
          const kv = Object.fromEntries(val.split(',').map((p) => { const [k, ...r] = p.split('='); return [k.trim(), r.join('=') || 'true']; }));
          const m: Record<string, any> = { type: kv.type ?? 'volume' };
          if (kv.source || kv.src) m.source = kv.source ?? kv.src;
          if (kv.target || kv.destination || kv.dst) m.target = kv.target ?? kv.destination ?? kv.dst;
          if (kv.readonly === 'true' || kv.ro === 'true' || 'readonly' in kv) m.read_only = true;
          push('volumes', m);
          break;
        }
        case '--ulimit': {
          const [name, lim] = val.split('=');
          const [soft, hard] = (lim ?? '').split(':');
          (s.props.ulimits ??= {})[name] = hard ? { soft: Number(soft), hard: Number(hard) } : Number(soft);
          break;
        }
        case '--stop-timeout':
          s.props.stop_grace_period = `${val}s`;
          break;
        case '--log-driver':
          (s.props.logging ??= {}).driver = val;
          break;
        case '--log-opt': {
          const [k, ...r] = val.split('=');
          ((s.props.logging ??= {}).options ??= {})[k] = r.join('=');
          break;
        }
        case '--health-cmd':
          (s.props.healthcheck ??= {}).test = ['CMD-SHELL', val];
          break;
        case '--health-interval':
          (s.props.healthcheck ??= {}).interval = val;
          break;
        case '--health-timeout':
          (s.props.healthcheck ??= {}).timeout = val;
          break;
        case '--health-retries':
          (s.props.healthcheck ??= {}).retries = Number(val);
          break;
        case '--health-start-period':
          (s.props.healthcheck ??= {}).start_period = val;
          break;
        case '--gpus':
          s.props.deploy = { resources: { reservations: { devices: [{ driver: 'nvidia', count: val === 'all' ? 'all' : Number(val.replace(/\D/g, '')) || 1, capabilities: ['gpu'] }] } } };
          break;
      }
    }
  }
  if (s.props.__aliases) {
    const aliases = s.props.__aliases;
    delete s.props.__aliases;
    const nets: string[] = s.props.networks ?? ['default'];
    s.props.networks = Object.fromEntries(nets.map((n: string) => [n, { aliases }]));
  }
  if (s.props.links) s.notes.push('--link is legacy; services on the same compose network can already reach each other by name.');
  return s;
}

// ---------------------------------------------------------------------------
// Minimal YAML emitter tailored for compose files
// ---------------------------------------------------------------------------
function q(v: string): string {
  if (v === '') return '""';
  if (/^[A-Za-z0-9_./@-][A-Za-z0-9_./@:=+-]*$/.test(v) && !/^(true|false|yes|no|on|off|null|~|y|n)$/i.test(v) && !/^[\d.:+-]+$/.test(v)) return v;
  return JSON.stringify(v);
}
function emit(v: any, indent: number): string {
  const pad = '  '.repeat(indent);
  if (v === null) return '';
  if (typeof v === 'boolean' || typeof v === 'number') return String(v);
  if (typeof v === 'string') return q(v);
  if (Array.isArray(v)) {
    if (!v.length) return '[]';
    return '\n' + v.map((x) => (x && typeof x === 'object' && !Array.isArray(x) ? `${pad}- ${emit(x, indent + 1).trimStart()}` : `${pad}- ${emit(x, indent + 1)}`)).join('\n');
  }
  const keys = Object.keys(v);
  if (!keys.length) return '{}';
  return '\n' + keys.map((k) => {
    const val = v[k];
    const s = emit(val, indent + 1);
    const key = /^[A-Za-z0-9_.-]+$/.test(k) ? k : JSON.stringify(k);
    if (val === null) return `${pad}${key}:`;
    return s.startsWith('\n') ? `${pad}${key}:${s}` : `${pad}${key}: ${s}`;
  }).join('\n');
}

function serviceName(s: Service, i: number, taken: Set<string>) {
  let base = s.name || s.image.split('/').pop()!.split(':')[0].split('@')[0] || `service${i + 1}`;
  base = base.toLowerCase().replace(/[^a-z0-9_-]+/g, '-').replace(/^-+|-+$/g, '') || `service${i + 1}`;
  let n = base;
  let k = 2;
  while (taken.has(n)) n = `${base}-${k++}`;
  taken.add(n);
  return n;
}

let lastNotes: string[] = [];
function convert(input: string, o: Record<string, any>): string {
  lastNotes = [];
  const text = input.replace(/\\\r?\n/g, ' ').replace(/\^\r?\n/g, ' ').replace(/`\r?\n/g, ' ');
  const cmds = text.split(/\n+|\s&&\s/).map((l) => l.trim()).filter((l) => /^(sudo\s+)?(docker|podman)\s+(container\s+)?(run|create)\b/.test(l));
  if (!cmds.length) throw new Error('Paste one or more "docker run" commands.');
  const services: Record<string, any> = {};
  const namedVolumes = new Set<string>();
  const networks = new Set<string>();
  const taken = new Set<string>();
  cmds.forEach((c, i) => {
    const args = shellSplit(c.replace(/^sudo\s+/, '').replace(/\bcontainer\s+(run|create)\b/, '$1'));
    const s = parseRun(args);
    if (!s.image) throw new Error(`No image found in: ${c.slice(0, 80)}…`);
    const name = serviceName(s, i, taken);
    const svc: Record<string, any> = { image: s.image };
    const order = ['container_name', 'hostname', 'platform', 'restart', 'entrypoint', 'command', 'user', 'working_dir', 'ports', 'expose', 'environment', 'env_file', 'volumes', 'tmpfs', 'networks', 'network_mode', 'extra_hosts', 'dns', 'dns_search', 'devices', 'cap_add', 'cap_drop', 'privileged', 'security_opt', 'sysctls', 'ulimits', 'mem_limit', 'mem_reservation', 'cpus', 'cpu_shares', 'shm_size', 'pid', 'ipc', 'init', 'read_only', 'stdin_open', 'tty', 'healthcheck', 'stop_signal', 'stop_grace_period', 'logging', 'labels', 'deploy'];
    if (!o.containerName) delete s.props.container_name;
    if (s.command.length) s.props.command = s.command.length === 1 ? s.command[0] : s.command;
    if (s.props.environment && o.envList) s.props.environment = Object.entries(s.props.environment).map(([k, v]) => (v === null ? k : `${k}=${v}`));
    for (const k of order) if (s.props[k] !== undefined) svc[k] = s.props[k];
    for (const k of Object.keys(s.props)) if (svc[k] === undefined && k !== 'container_name') svc[k] = s.props[k];
    for (const v of svc.volumes ?? []) {
      const src = typeof v === 'string' ? v.split(':')[0] : v.type === 'volume' ? v.source : undefined;
      if (src && !/^[./~$]/.test(src) && !src.startsWith('/') && /^[A-Za-z0-9][A-Za-z0-9_.-]*$/.test(src) && (typeof v !== 'string' || v.includes(':'))) namedVolumes.add(src);
    }
    const nets = Array.isArray(svc.networks) ? svc.networks : svc.networks ? Object.keys(svc.networks) : [];
    for (const n of nets) if (n !== 'default') networks.add(n);
    services[name] = svc;
    lastNotes.push(...s.notes.map((n) => `${name}: ${n}`));
  });
  const doc: Record<string, any> = { services };
  if (namedVolumes.size) doc.volumes = Object.fromEntries([...namedVolumes].map((v) => [v, null]));
  if (networks.size) doc.networks = Object.fromEntries([...networks].map((n) => [n, o.externalNets ? { external: true } : null]));
  return (o.version ? 'version: "3.8"\n\n' : '') + emit(doc, 0).trimStart().replace(/\n(volumes|networks):/g, '\n\n$1:') + '\n';
}

export default textTool({
  options: [
    { key: 'containerName', label: 'Keep container_name', type: 'checkbox', default: true },
    { key: 'envList', label: 'Environment as list (KEY=value)', type: 'checkbox' },
    { key: 'externalNets', label: 'Mark custom networks as external', type: 'checkbox', default: true, hint: 'docker run uses networks that already exist' },
    { key: 'version', label: 'Add legacy version: "3.8"', type: 'checkbox' },
  ],
  transform: (s, o) => (s.trim() ? convert(s, o) : ''),
  initial: `docker run -d --name web \\
  -p 8080:80 -p 443:443 \\
  -v ./site:/usr/share/nginx/html:ro \\
  -v nginx_logs:/var/log/nginx \\
  -e TZ=Asia/Kolkata -e NGINX_HOST=example.com \\
  --restart unless-stopped \\
  --network frontend \\
  --health-cmd "curl -f http://localhost/ || exit 1" --health-interval 30s \\
  nginx:1.27-alpine

docker run -d --name db -e POSTGRES_PASSWORD=change-me -e POSTGRES_DB=app \\
  -v pgdata:/var/lib/postgresql/data --network frontend --shm-size 256m \\
  postgres:17 -c max_connections=200`,
  sample: 'docker run -it --rm --gpus all -p 8888:8888 -v "$PWD":/workspace -w /workspace --ipc host pytorch/pytorch:latest jupyter lab --ip=0.0.0.0 --allow-root',
  mono: true,
  inputLabel: 'docker run command(s)',
  outputLabel: 'docker-compose.yml',
  downloadName: 'docker-compose.yml',
  extra: () => (lastNotes.length ? h('div', { style: 'margin-top:10px' }, notice(h('div', null, h('strong', null, 'Notes: '), lastNotes.join(' ')), 'warn')) : null),
});
