/** Made-up data for the "Try with a sample" buttons. */
export const SAMPLE_VCF = `BEGIN:VCARD
VERSION:2.1
N;CHARSET=UTF-8;ENCODING=QUOTED-PRINTABLE:=E0=A4=B6=E0=A4=B0=E0=A5=8D=E0=A4=AE=E0=A4=BE;=E0=A4=B0=E0=A4=BE=E0=A4=AE;;;
FN;CHARSET=UTF-8;ENCODING=QUOTED-PRINTABLE:=E0=A4=B0=E0=A4=BE=E0=A4=AE=20=E0=A4=B6=E0=A4=B0=E0=A5=8D=
=E0=A4=AE=E0=A4=BE
TEL;CELL;PREF:09876500001
TEL;HOME:01412700001
END:VCARD
BEGIN:VCARD
VERSION:3.0
N:Verma;Asha;;;
FN:Asha Verma 🌸
TEL;TYPE=CELL:+91 98765 00002
EMAIL;TYPE=WORK:asha@example.com
ORG:Example Stores;Accounts
TITLE:Manager
ADR;TYPE=HOME:;;12 MG Road;Jaipur;Rajasthan;302001;India
BDAY:1990-08-15
NOTE:Met at the trade fair\\nCalls after 6 pm
CATEGORIES:Work,Suppliers
END:VCARD
BEGIN:VCARD
VERSION:3.0
N:;Ram Office;;;
FN:Ram Office
TEL;TYPE=CELL:+919876500001
EMAIL;TYPE=INTERNET:ram@example.com
END:VCARD
BEGIN:VCARD
VERSION:4.0
N:Khan;Imran;;;
FN:Imran Khan
TEL;VALUE=uri;TYPE="cell,voice":tel:+91-98765-00003
BDAY:--1002
END:VCARD
`;
const NAMES = ['Aarav Sharma', 'Priya Patel', 'Rohan Verma', 'Ananya Iyer', 'Kabir Singh', 'Meera Nair', 'Arjun Reddy', 'सुनीता देवी', 'Farhan Ali', 'Neha Gupta'];
export const samplePhones = () => 'Name\tMobile\tEmail\tClass\n' + NAMES.map((n, i) => `${n}\t${['98765 00011', '09876500012', '+91 9876500013', '9876500014', '919876500015', '98765000', '9876500017', '९८७६५०००१८', '9876500019 / 9876500020', '9876500021'][i]}\t${/[a-z]/i.test(n) ? n.split(' ')[0].toLowerCase() + '@example.com' : ''}\t${i % 2 ? '10B' : '10A'}`).join('\n');

export const sampleSales = () => {
  const shops = ['Jaipur', 'Lucknow', 'Pune', 'Kochi'];
  const goods: [string, string, number][] = [['Rice 5 kg', 'Grocery', 320], ['Sugar 1 kg', 'Grocery', 46], ['Notebook', 'Stationery', 45], ['Pen box', 'Stationery', 120], ['LED bulb', 'Electrical', 99], ['Extension board', 'Electrical', 260]];
  const people = ['Asha', 'Imran', 'Ravi'];
  const out = ['Bill no,Date,Shop,Item,Group,Sold by,Pieces,Amount'];
  let s = 20250403;
  const rnd = (n: number) => Math.floor(((s = (s * 48271) % 2147483647) / 2147483647) * n);
  for (let i = 0; i < 240; i++) {
    const d = new Date(Date.UTC(2025, 1, 3 + Math.floor(i * 2.2)));
    const g = goods[rnd(6)];
    const q = 1 + rnd(9);
    out.push(`${String(i + 1).padStart(5, '0')},${String(d.getUTCDate()).padStart(2, '0')}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${d.getUTCFullYear()},${shops[rnd(4)]},${g[0]},${g[1]},${people[rnd(3)]},${q},${q * g[2]}`);
  }
  return out.join('\n');
};
export const sampleOld = () => 'Code,Item,Price,Stock,Supplier\n00101,Rice 5 kg,320,40,Gupta Traders\n00102,Sugar 1 kg,46,120,Gupta Traders\n00103,Notebook,45,300,Paper House\n00104,Pen box,120,80,Paper House\n00105,LED bulb,99,65,Bright Electric\n00106,Extension board,260,22,Bright Electric';
export const sampleNew = () => 'Code,Item,Price,Stock,Supplier\n00101,Rice 5 kg,340,38,Gupta Traders\n00102,Sugar 1 kg,46,120,gupta traders\n00103,Notebook,45,280,Paper House\n00105,LED bulb,99.00,65,Bright Electric\n00106,Extension board,275,22,Bright Electric\n00107,Candle pack,60,150,Bright Electric';
export const sampleLabels = () => 'Name,Code,Price\nRice 5 kg,890123400001,320\nSugar 1 kg,890123400002,46\nNotebook,890123400003,45\nPen box,890123400004,120\nLED bulb,890123400005,99\nगेहूँ 10 किलो,890123400006,410\nCandle pack,8901234000070,60\nMatch box,8901234000081,12';
