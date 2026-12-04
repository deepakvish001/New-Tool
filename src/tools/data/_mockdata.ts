/** Seedable fake-data generators (no external data, everything is generated locally). */

export type Rng = () => number;
export function rng(seed: number | string): Rng {
  let s = typeof seed === 'number' ? seed >>> 0 : hashStr(seed);
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

const split = (s: string) => s.split(' ');
export const FIRST_GLOBAL = split('James Mary John Patricia Robert Jennifer Michael Linda William Elizabeth David Barbara Richard Susan Joseph Jessica Thomas Sarah Charles Karen Daniel Lisa Matthew Nancy Anthony Betty Mark Sandra Paul Ashley Steven Emily Andrew Donna Joshua Michelle Kevin Carol Brian Amanda George Melissa Emma Olivia Liam Noah Sophia Mia Lucas Ethan Chloe Hannah Leo Zoe Maya Ella Isaac Nora Hugo Clara Mateo Lucia Sofia Elena Yuki Hiro Chen Wei Mei Ana Luis Carlos Fatima Omar Aisha Ali Lars Ingrid Pierre Camille');
export const FIRST_INDIA = split('Aarav Vivaan Aditya Vihaan Arjun Sai Reyansh Ayaan Krishna Ishaan Shaurya Atharv Advik Pranav Rohan Kabir Rahul Amit Vikram Karan Ananya Diya Saanvi Aadhya Pari Anika Navya Myra Sara Ira Priya Pooja Neha Kavya Riya Isha Meera Sneha Divya Lakshmi Aditi Nisha Tanvi Shreya Rajesh Suresh Manoj Deepak Sunita Anjali');
export const LAST_GLOBAL = split('Smith Johnson Williams Brown Jones Garcia Miller Davis Rodriguez Martinez Hernandez Lopez Gonzalez Wilson Anderson Thomas Taylor Moore Jackson Martin Lee Perez Thompson White Harris Sanchez Clark Ramirez Lewis Robinson Walker Young Allen King Wright Scott Torres Nguyen Hill Flores Green Adams Nelson Baker Hall Rivera Campbell Mitchell Carter Roberts Müller Schmidt Rossi Dubois Kim Park Tanaka Sato Wang Li Zhang Silva Santos Novak Jensen');
export const LAST_INDIA = split('Sharma Verma Patel Gupta Singh Kumar Reddy Iyer Nair Menon Rao Joshi Mehta Shah Desai Kulkarni Chopra Malhotra Kapoor Agarwal Bansal Mishra Pandey Tiwari Yadav Chatterjee Banerjee Mukherjee Das Bose Pillai Naidu Gowda Hegde Shetty Saxena Srivastava Bhat Jain Khan');
export const CITIES_GLOBAL: [string, string, string][] = [
  ['New York', 'NY', 'United States'], ['Los Angeles', 'CA', 'United States'], ['Chicago', 'IL', 'United States'], ['Houston', 'TX', 'United States'], ['Seattle', 'WA', 'United States'], ['Boston', 'MA', 'United States'], ['Austin', 'TX', 'United States'], ['Denver', 'CO', 'United States'],
  ['London', 'England', 'United Kingdom'], ['Manchester', 'England', 'United Kingdom'], ['Edinburgh', 'Scotland', 'United Kingdom'], ['Toronto', 'ON', 'Canada'], ['Vancouver', 'BC', 'Canada'], ['Sydney', 'NSW', 'Australia'], ['Melbourne', 'VIC', 'Australia'],
  ['Berlin', 'Berlin', 'Germany'], ['Munich', 'Bavaria', 'Germany'], ['Paris', 'Île-de-France', 'France'], ['Lyon', 'Auvergne-Rhône-Alpes', 'France'], ['Madrid', 'Madrid', 'Spain'], ['Barcelona', 'Catalonia', 'Spain'], ['Rome', 'Lazio', 'Italy'], ['Milan', 'Lombardy', 'Italy'],
  ['Amsterdam', 'North Holland', 'Netherlands'], ['Stockholm', 'Stockholm', 'Sweden'], ['Tokyo', 'Tokyo', 'Japan'], ['Osaka', 'Osaka', 'Japan'], ['Singapore', 'Singapore', 'Singapore'], ['Dubai', 'Dubai', 'United Arab Emirates'], ['São Paulo', 'SP', 'Brazil'], ['Mexico City', 'CDMX', 'Mexico'], ['Cape Town', 'Western Cape', 'South Africa'],
];
export const CITIES_INDIA: [string, string, string][] = [
  ['Mumbai', 'Maharashtra', 'India'], ['Pune', 'Maharashtra', 'India'], ['Nagpur', 'Maharashtra', 'India'], ['Delhi', 'Delhi', 'India'], ['Bengaluru', 'Karnataka', 'India'], ['Mysuru', 'Karnataka', 'India'], ['Hyderabad', 'Telangana', 'India'], ['Chennai', 'Tamil Nadu', 'India'], ['Coimbatore', 'Tamil Nadu', 'India'],
  ['Kolkata', 'West Bengal', 'India'], ['Ahmedabad', 'Gujarat', 'India'], ['Surat', 'Gujarat', 'India'], ['Jaipur', 'Rajasthan', 'India'], ['Lucknow', 'Uttar Pradesh', 'India'], ['Kanpur', 'Uttar Pradesh', 'India'], ['Kochi', 'Kerala', 'India'], ['Thiruvananthapuram', 'Kerala', 'India'], ['Indore', 'Madhya Pradesh', 'India'], ['Bhopal', 'Madhya Pradesh', 'India'], ['Chandigarh', 'Chandigarh', 'India'], ['Patna', 'Bihar', 'India'], ['Bhubaneswar', 'Odisha', 'India'], ['Guwahati', 'Assam', 'India'],
];
const STREETS = split('Main Oak Pine Maple Cedar Elm Park Lake Hill Sunset River Church Market Station Mill Garden Bridge Spring High Victoria');
const STREET_KIND = split('Street Avenue Road Lane Drive Way Boulevard Court Place');
const IN_AREAS = split('MG Road|Linking Road|Park Street|Anna Salai|Residency Road|Brigade Road|FC Road|Banjara Hills|Indiranagar|Koramangala|Andheri West|Salt Lake|Civil Lines|Model Town|Sector 15|Gandhi Nagar'.replace(/ /g, '_').replace(/\|/g, ' ')).map((s) => s.replace(/_/g, ' '));
const DOMAINS = split('example.com example.org example.net mail.test inbox.test demo.dev');
const CO_A = split('Acme Globex Initech Umbrella Stark Wayne Wonka Hooli Vandelay Soylent Cyberdyne Tyrell Aperture Gringotts Oscorp Nakatomi Monarch Pied Blue Bright Silver Quantum Nova Apex Zenith Crimson Summit Evergreen Lotus Saffron Indigo Ganga');
const CO_B = split('Labs Systems Industries Technologies Solutions Holdings Group Dynamics Ventures Networks Analytics Foods Logistics Retail Studios Partners Works Digital');
const CO_C = split('Inc. LLC Ltd. GmbH Pvt. Ltd. Co. Corp.'.replace('Pvt. Ltd.', 'Pvt_Ltd.')).map((s) => s.replace('_', ' '));
const DEPTS = split('Engineering Sales Marketing Finance Operations Support Design Product HR Legal');
const TITLES = split('Engineer Manager Analyst Designer Consultant Director Specialist Coordinator Associate Lead Architect Administrator');
const LEVELS = split('Junior Senior Principal Staff Chief Assistant');
const P_ADJ = split('Ergonomic Smart Wireless Organic Portable Premium Compact Classic Eco Ultra Deluxe Handmade Rustic Sleek Durable Lightweight');
const P_MAT = split('Cotton Steel Wooden Bamboo Leather Ceramic Glass Silicone Aluminium Linen Copper');
const P_NOUN = split('Chair Lamp Backpack Headphones Bottle Notebook Keyboard Mouse Speaker Watch Jacket Mug Kettle Blender Charger Desk Wallet Sneakers Saree Kurta Tiffin');
const P_CAT = split('Electronics Home Kitchen Fashion Sports Books Beauty Toys Grocery Office Garden');
const STATUSES = split('pending processing shipped delivered cancelled returned');
const PAYMENTS = split('card upi netbanking wallet cod paypal');
const COLORS = split('red blue green black white yellow purple orange pink grey teal navy');
export const LOREM = split('lorem ipsum dolor sit amet consectetur adipiscing elit sed do eiusmod tempor incididunt ut labore et dolore magna aliqua enim ad minim veniam quis nostrud exercitation ullamco laboris nisi aliquip ex ea commodo consequat duis aute irure in reprehenderit voluptate velit esse cillum fugiat nulla pariatur excepteur sint occaecat cupidatat non proident sunt culpa qui officia deserunt mollit anim id est laborum');

export class Faker {
  r: Rng;
  india: boolean;
  private seq = new Map<string, number>();
  constructor(seed: number | string = 42, locale: 'global' | 'india' | 'mixed' = 'mixed') {
    this.r = rng(seed);
    this.india = locale === 'india';
    this.locale = locale;
  }
  locale: string;
  float(min = 0, max = 1) {
    return min + this.r() * (max - min);
  }
  int(min: number, max: number) {
    return Math.floor(min + this.r() * (max - min + 1));
  }
  bool(p = 0.5) {
    return this.r() < p;
  }
  pick<T>(a: readonly T[]): T {
    return a[Math.floor(this.r() * a.length)];
  }
  next(key = 'id', start = 1) {
    const v = this.seq.get(key) ?? start;
    this.seq.set(key, v + 1);
    return v;
  }
  private isIndia() {
    return this.locale === 'india' || (this.locale === 'mixed' && this.r() < 0.5);
  }
  person() {
    const ind = this.isIndia();
    const first = this.pick(ind ? FIRST_INDIA : FIRST_GLOBAL);
    const last = this.pick(ind ? LAST_INDIA : LAST_GLOBAL);
    const [city, state, country] = this.pick(ind ? CITIES_INDIA : CITIES_GLOBAL);
    return { first, last, city, state, country, india: ind };
  }
  firstName() {
    return this.person().first;
  }
  lastName() {
    return this.person().last;
  }
  fullName() {
    const p = this.person();
    return `${p.first} ${p.last}`;
  }
  email(first?: string, last?: string) {
    const f = (first ?? this.firstName()).toLowerCase().normalize('NFKD').replace(/[^a-z]/g, '');
    const l = (last ?? this.lastName()).toLowerCase().normalize('NFKD').replace(/[^a-z]/g, '');
    const style = this.int(0, 3);
    const user = style === 0 ? `${f}.${l}` : style === 1 ? `${f}${l[0] ?? ''}` : style === 2 ? `${f[0] ?? ''}${l}` : `${f}${this.int(1, 99)}`;
    return `${user}@${this.pick(DOMAINS)}`;
  }
  username(first?: string, last?: string) {
    const f = (first ?? this.firstName()).toLowerCase().replace(/[^a-z]/g, '');
    const l = (last ?? this.lastName()).toLowerCase().replace(/[^a-z]/g, '');
    return `${f}${this.pick(['_', '.', ''])}${l.slice(0, this.int(1, 5))}${this.int(1, 999)}`;
  }
  phone(india?: boolean) {
    if (india ?? this.locale === 'india') return `+91 ${this.pick(['9', '8', '7', '6'])}${this.digits(4)} ${this.digits(5)}`;
    return `+1 (${this.int(201, 989)}) ${this.int(200, 999)}-${this.digits(4)}`;
  }
  digits(n: number) {
    let s = '';
    for (let i = 0; i < n; i++) s += Math.floor(this.r() * 10);
    return s;
  }
  street(india?: boolean) {
    if (india) return `${this.int(1, 450)}, ${this.pick(IN_AREAS)}`;
    return `${this.int(10, 9999)} ${this.pick(STREETS)} ${this.pick(STREET_KIND)}`;
  }
  zip(india?: boolean) {
    return india ? String(this.int(110001, 855999)) : this.digits(5);
  }
  city() {
    return this.person().city;
  }
  country() {
    return this.person().country;
  }
  company() {
    return `${this.pick(CO_A)} ${this.pick(CO_B)}${this.bool(0.4) ? ' ' + this.pick(CO_C) : ''}`;
  }
  jobTitle() {
    return `${this.bool(0.5) ? this.pick(LEVELS) + ' ' : ''}${this.pick(TITLES)}`;
  }
  department() {
    return this.pick(DEPTS);
  }
  product() {
    return `${this.pick(P_ADJ)} ${this.bool(0.5) ? this.pick(P_MAT) + ' ' : ''}${this.pick(P_NOUN)}`;
  }
  category() {
    return this.pick(P_CAT);
  }
  color() {
    return this.pick(COLORS);
  }
  status() {
    return this.pick(STATUSES);
  }
  payment() {
    return this.pick(PAYMENTS);
  }
  uuid() {
    const hx = (n: number) => {
      let s = '';
      for (let i = 0; i < n; i++) s += Math.floor(this.r() * 16).toString(16);
      return s;
    };
    return `${hx(8)}-${hx(4)}-4${hx(3)}-${'89ab'[Math.floor(this.r() * 4)]}${hx(3)}-${hx(12)}`;
  }
  date(from = '2020-01-01', to = '2025-12-31') {
    const a = Date.parse(from);
    const b = Date.parse(to);
    return new Date(a + this.r() * (b - a)).toISOString().slice(0, 10);
  }
  datetime(from = '2023-01-01', to = '2025-12-31') {
    const a = Date.parse(from);
    const b = Date.parse(to);
    return new Date(a + this.r() * (b - a)).toISOString().replace(/\.\d{3}Z$/, 'Z');
  }
  ipv4() {
    return `${this.int(11, 223)}.${this.int(0, 255)}.${this.int(0, 255)}.${this.int(1, 254)}`;
  }
  url() {
    return `https://www.${this.pick(CO_A).toLowerCase()}${this.pick(['.com', '.io', '.dev', '.in', '.org'])}/${this.pick(LOREM)}`;
  }
  words(n = 3) {
    return Array.from({ length: n }, () => this.pick(LOREM)).join(' ');
  }
  sentence(min = 6, max = 14) {
    const s = this.words(this.int(min, max));
    return s[0].toUpperCase() + s.slice(1) + '.';
  }
  price(min = 5, max = 500) {
    return Math.round(this.float(min, max) * 100) / 100;
  }
  hexColor() {
    return '#' + this.int(0, 0xffffff).toString(16).padStart(6, '0');
  }
}

export type DatasetId = 'users' | 'orders' | 'products' | 'employees' | 'companies' | 'transactions';
export const DATASETS: { value: DatasetId; label: string }[] = [
  { value: 'users', label: 'Users / customers' },
  { value: 'orders', label: 'Orders' },
  { value: 'products', label: 'Products' },
  { value: 'employees', label: 'Employees' },
  { value: 'companies', label: 'Companies' },
  { value: 'transactions', label: 'Bank transactions' },
];

export function makeRecord(f: Faker, kind: DatasetId, i: number): Record<string, string | number | boolean | null> {
  switch (kind) {
    case 'users': {
      const p = f.person();
      return {
        id: i + 1,
        first_name: p.first,
        last_name: p.last,
        email: f.email(p.first, p.last),
        phone: f.phone(p.india),
        city: p.city,
        state: p.state,
        country: p.country,
        age: f.int(18, 72),
        signup_date: f.date('2021-01-01', '2025-11-30'),
        is_active: f.bool(0.8),
        plan: f.pick(['free', 'pro', 'business']),
      };
    }
    case 'orders': {
      const qty = f.int(1, 5);
      const price = f.price(4, 350);
      const p = f.person();
      return {
        order_id: `ORD-${String(100000 + i).padStart(6, '0')}`,
        customer: `${p.first} ${p.last}`,
        email: f.email(p.first, p.last),
        product: f.product(),
        category: f.category(),
        quantity: qty,
        unit_price: price,
        total: Math.round(qty * price * 100) / 100,
        currency: p.india ? 'INR' : 'USD',
        payment: f.payment(),
        status: f.status(),
        ordered_at: f.datetime('2024-01-01', '2025-11-30'),
        city: p.city,
        country: p.country,
      };
    }
    case 'products':
      return {
        sku: `SKU-${f.digits(6)}`,
        name: f.product(),
        category: f.category(),
        price: f.price(3, 900),
        stock: f.int(0, 500),
        rating: Math.round(f.float(2.5, 5) * 10) / 10,
        color: f.color(),
        weight_kg: Math.round(f.float(0.05, 12) * 100) / 100,
        in_stock: f.bool(0.85),
        added_on: f.date('2022-01-01', '2025-11-30'),
      };
    case 'employees': {
      const p = f.person();
      return {
        employee_id: `E${String(1001 + i)}`,
        name: `${p.first} ${p.last}`,
        email: `${p.first.toLowerCase()}.${p.last.toLowerCase().replace(/[^a-z]/g, '')}@company.test`,
        department: f.department(),
        title: f.jobTitle(),
        salary: p.india ? f.int(300, 4500) * 1000 : f.int(40, 240) * 1000,
        currency: p.india ? 'INR' : 'USD',
        hire_date: f.date('2012-01-01', '2025-10-31'),
        city: p.city,
        country: p.country,
        remote: f.bool(0.3),
      };
    }
    case 'companies': {
      const p = f.person();
      return {
        id: i + 1,
        name: f.company(),
        industry: f.pick(['Software', 'Retail', 'Healthcare', 'Finance', 'Manufacturing', 'Education', 'Logistics', 'Media', 'Energy', 'Hospitality']),
        employees: f.int(5, 25000),
        founded: f.int(1950, 2023),
        revenue_musd: Math.round(f.float(0.2, 4000) * 10) / 10,
        website: f.url(),
        city: p.city,
        country: p.country,
        phone: f.phone(p.india),
      };
    }
    case 'transactions': {
      const credit = f.bool(0.35);
      const amt = Math.round(f.float(5, credit ? 5000 : 900) * 100) / 100;
      return {
        txn_id: f.uuid(),
        date: f.datetime('2025-01-01', '2025-11-30'),
        description: credit ? f.pick(['Salary', 'Refund', 'Transfer in', 'Interest', 'Cashback']) : f.pick(['Groceries', 'Fuel', 'Restaurant', 'Electricity bill', 'Mobile recharge', 'Online shopping', 'Rent', 'Subscription', 'ATM withdrawal', 'Pharmacy']),
        type: credit ? 'credit' : 'debit',
        amount: credit ? amt : -amt,
        channel: f.pick(['UPI', 'card', 'NEFT', 'IMPS', 'cash', 'auto-debit']),
        account: `XXXX${f.digits(4)}`,
        status: f.bool(0.97) ? 'completed' : 'failed',
      };
    }
  }
}
