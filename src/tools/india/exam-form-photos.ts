/** Exam and visa presets for the shared photo/signature engine. */
import { tools } from '../../lib/factories';
import { formTool, type SlotSpec } from './_exam-form';

const passport = (o: Partial<SlotSpec> = {}): SlotSpec => ({
  id: 'photo', label: 'Photo', kind: 'photo', w: 3.5, h: 4.5, unit: 'cm', dpi: 200, minKB: 10, maxKB: 200, whiteBg: true, ...o,
});
const sign = (o: Partial<SlotSpec> = {}): SlotSpec => ({
  id: 'signature', label: 'Signature', kind: 'signature', w: 3.5, h: 1.5, unit: 'cm', dpi: 200, minKB: 4, maxKB: 30, ...o,
});
const thumb = (o: Partial<SlotSpec> = {}): SlotSpec => ({
  id: 'thumb', label: 'Thumb impression', kind: 'thumb', w: 240, h: 240, unit: 'px', dpi: 200, minKB: 20, maxKB: 50, ...o,
});

const bankSlots = (): SlotSpec[] => [
  passport({ w: 200, h: 230, unit: 'px', minKB: 20, maxKB: 50 }),
  sign({ w: 140, h: 60, unit: 'px', minKB: 10, maxKB: 20, tip: 'Sign in black ink on white paper. Signatures in capital letters are normally rejected.' }),
  thumb({ label: 'Left thumb', tip: 'Use a clear left thumb impression in black or blue ink on white paper.' }),
  { id: 'declaration', label: 'Declaration', kind: 'document', w: 800, h: 400, unit: 'px', dpi: 200, minKB: 50, maxKB: 100, tip: 'Write the declaration text from the notification yourself, in English, in running handwriting.' },
];

const upscSlots = (): SlotSpec[] => [
  passport({ w: 700, h: 900, unit: 'px', dpi: 300, minKB: 20, maxKB: 200, file: 'photo', limits: 'No fixed pixel size (700 × 900 px here)', tip: 'The face should fill about three quarters of the photo.' }),
  sign({ w: 450, h: 500, unit: 'px', dpi: 200, minKB: 20, maxKB: 100, range: { minW: 350, minH: 350, maxW: 500, maxH: 500 }, file: 'signature', tip: 'Sign three times, one below the other, in black ink on plain white paper, then photograph or scan all three together.' }),
];

const ntaPhoto = (o: Partial<SlotSpec> = {}) => passport({ dpi: 300, tip: 'About 80% of the image should be the face, with both ears visible, on a white background.', ...o });

export default tools({
  'ssc-photo-signature-resizer': formTool({
    prefix: 'ssc',
    basis: 'SSC CGL 2026 notice (21 May 2026)',
    confirmed: 'Not confirmed. The figures come from exam guides that quote the notice, because the notice itself could not be opened. The photo tab uses older limits.',
    site: 'ssc.gov.in',
    slots: [
      sign({ w: 6, h: 2, minKB: 10, maxKB: 20, tip: 'Sign in black or dark blue ink on plain white paper, then crop close to the signature.' }),
      passport({ minKB: 20, maxKB: 50, tip: 'SSC now captures the photo live in the application form. Use this tab only for a form that still asks for a photo file.' }),
    ],
    notes: [
      'SSC takes your photo live through the webcam or the app, so the signature is normally the only image you upload.',
      'The notice is reported to give about 6 × 2 cm in the main text and about 4 × 2 cm in an annexure. Change the width if the form asks for 4 cm.',
    ],
  }),
  'upsc-photo-signature-resizer': formTool({
    prefix: 'upsc',
    basis: 'UPSC application instructions, 2026',
    confirmed: 'Not confirmed. The figures come from exam guides that quote the notice, because the notice itself could not be opened.',
    site: 'upsconline.nic.in',
    slots: upscSlots(),
    notes: ['The 2026 rules ask for three signatures in one image, placed one below the other.', 'The photo must match the live photo taken while you apply.'],
  }),
  'nda-photo-signature-resizer': formTool({
    prefix: 'nda',
    basis: 'UPSC NDA and NA (II) 2026 notice',
    confirmed: 'Not confirmed. The figures come from exam guides that quote the notice, because the notice itself could not be opened.',
    site: 'upsconline.nic.in',
    slots: upscSlots(),
    notes: ['NDA and NA applications go through the UPSC portal, so this preset uses the UPSC upload limits.', 'Guides to the NDA (II) 2026 notice say three signatures in one image. Check whether your notice asks for one or three.'],
  }),
  'ibps-photo-signature-resizer': formTool({
    prefix: 'ibps',
    basis: 'IBPS PO/MT and Clerk (CRP XVI) 2026 notifications',
    confirmed: 'Yes, all four sizes and KB limits match the scanning guidelines in both notifications.',
    site: 'ibps.in',
    slots: bankSlots(),
    notes: ['IBPS forms also take a live webcam photo. That is captured in the form itself.', 'The photo should be 4.5 × 3.5 cm in print; 200 × 230 px is the preferred upload size.'],
  }),
  'sbi-photo-signature-resizer': formTool({
    prefix: 'sbi',
    basis: 'SBI PO 2026 advertisement',
    confirmed: 'Not confirmed. The figures come from exam guides that quote the notice, because the notice itself could not be opened. They match the IBPS limits, which are confirmed.',
    site: 'sbi.bank.in/web/careers',
    slots: bankSlots(),
    notes: ['Guides give the same limits for SBI PO and Clerk forms. Check the SO advertisement for your post.', 'The thumb impression and declaration are separate files, so prepare all four before you start.'],
  }),
  'rrb-photo-signature-resizer': formTool({
    prefix: 'rrb',
    basis: 'RRB NTPC (CEN 07/2026) notification',
    confirmed: 'Signature: yes. Photo: no, because the 2026 notice takes the photo live and gives no file limit.',
    site: 'rrbapply.gov.in',
    slots: [
      sign({ w: 35, h: 20, unit: 'mm', dpi: 300, minKB: 30, maxKB: 49, range: { minW: 140, minH: 60 }, limits: '35 × 20 mm box, at least 140 × 60 px', tip: 'Sign in running handwriting in black ink on white paper, not in block letters.' }),
      passport({ w: 35, h: 45, unit: 'mm', dpi: 300, minKB: 30, maxKB: 50, tip: 'The 2026 RRB notices capture the photo live. Use this tab for a notice that still asks for a file.' }),
    ],
    notes: ['The signature box size differs by notice: 35 × 20 mm for NTPC (CEN 07/2026) and 50 × 20 mm for Station Master (CEN 08/2026). Change the width to match yours.', 'The photo tab uses 30–50 KB as a middle value, because older notices gave different ranges.', 'This is for Railway Recruitment Board forms. For IBPS RRB (regional rural banks) use the IBPS resizer.'],
  }),
  'neet-photo-signature-resizer': formTool({
    prefix: 'neet',
    basis: 'NEET (UG) 2026 information bulletin (NTA)',
    confirmed: 'Yes for the passport photo, signature and finger impressions. The postcard photo limit is from exam guides.',
    site: 'neet.nta.nic.in',
    slots: [
      ntaPhoto(),
      { id: 'postcard-photo', label: 'Postcard photo', kind: 'photo', w: 600, h: 900, unit: 'px', dpi: 150, minKB: 10, maxKB: 200, whiteBg: true, limits: '4 × 6 in (600 × 900 px at 150 DPI)' },
      sign({ dpi: 300, minKB: 10, maxKB: 100 }),
      { id: 'fingers-thumb', label: 'Fingers and thumb', kind: 'thumb', w: 900, h: 600, unit: 'px', dpi: 150, minKB: 10, maxKB: 200, tip: 'Photograph the sheet with your left and right hand finger and thumb impressions as the bulletin shows.' },
    ],
    notes: ['The form also captures a live photo. The 2026 upload list does not include a postcard photo, but the bulletin tells candidates to keep postcard size prints.', 'Earlier cycles used 4–30 KB or 10–50 KB for the signature. A file of 10–30 KB fits all of them.', 'Only the KB limits are fixed for the fingerprint sheet. The pixel size here is a practical default.'],
  }),
  'jee-photo-signature-resizer': formTool({
    prefix: 'jee-main',
    basis: 'JEE (Main) 2027 information bulletin (NTA)',
    confirmed: 'Yes for the KB limits, which are the same in the 2026 bulletin. The bulletin gives no size in cm; 3.5 × 4.5 cm and 3.5 × 1.5 cm are the usual shapes.',
    site: 'jeemain.nta.nic.in',
    slots: [ntaPhoto(), sign({ dpi: 300, minKB: 10, maxKB: 100 })],
    notes: ['Some guides still quote 4–30 KB for the signature. A file of 10–30 KB satisfies both.', 'The form also captures a live photo.', 'JEE Advanced has its own form and may use other limits.'],
  }),
  'gate-photo-signature-resizer': formTool({
    prefix: 'gate',
    basis: 'GATE 2027 photograph and signature page (IIT Madras)',
    confirmed: 'Yes, against the GATE 2027 page.',
    site: 'gate2027.iitm.ac.in',
    slots: [
      passport({ w: 480, h: 620, unit: 'px', dpi: 300, minKB: 5, maxKB: 600, range: { minW: 200, minH: 260, maxW: 530, maxH: 690 }, head: [0.6, 0.7], tip: 'The face should cover 60–70% of the photo, on a plain white background.' }),
      sign({ w: 560, h: 170, unit: 'px', dpi: 200, minKB: 3, maxKB: 300, range: { minW: 250, minH: 80, maxW: 580, maxH: 180 }, tip: 'Use black or dark blue ink. The signature should cover 70–80% of the image.' }),
    ],
    notes: ['The photo width divided by its height must be between 0.66 and 0.89.', 'The signature must be 2.75 to 3.75 times as wide as it is tall.'],
  }),
  'cuet-photo-signature-resizer': formTool({
    prefix: 'cuet',
    basis: 'CUET (UG) 2026 information bulletin (NTA)',
    confirmed: 'Yes for the CUET UG KB limits. CUET PG was not checked. The bulletin gives no size in cm.',
    site: 'cuet.nta.nic.in',
    slots: [ntaPhoto(), sign({ dpi: 300, minKB: 10, maxKB: 50 })],
    notes: ['Earlier CUET cycles listed 4–30 KB for the signature. If your bulletin still says so, set the maximum to 30.'],
  }),
  'ugc-net-photo-signature-resizer': formTool({
    prefix: 'ugc-net',
    basis: 'UGC NET December 2026 information bulletin (NTA)',
    confirmed: 'Yes for the KB limits. The size in cm is the usual shape for NTA forms.',
    site: 'ugcnet.nta.nic.in',
    slots: [ntaPhoto(), sign({ dpi: 300, minKB: 10, maxKB: 50 })],
    notes: ['The June 2026 bulletin also mentioned 4–30 KB for the signature in one place. A file of 10–30 KB meets both ranges.', 'The form also captures a live photo.'],
  }),
  'ctet-photo-signature-resizer': formTool({
    prefix: 'ctet',
    basis: 'CTET September 2026 information bulletin (CBSE)',
    confirmed: 'Yes, both sizes and KB limits.',
    site: 'ctet.nic.in',
    slots: [passport({ dpi: 300, minKB: 10, maxKB: 100 }), sign({ dpi: 300, minKB: 3, maxKB: 30 })],
    notes: ['Only JPG or JPEG is accepted. PNG and PDF uploads are a common reason for errors.'],
  }),
  'pan-card-photo-resizer': formTool({
    prefix: 'pan',
    basis: 'Protean (NSDL) and UTIITSL online PAN instructions, 2026',
    confirmed: 'Protean: yes for the size in cm, 200 DPI and KB limits. UTIITSL: no, those figures come from guides.',
    site: 'the Protean or UTIITSL PAN page you are using',
    slots: [
      passport({ id: 'protean-photo', label: 'Protean photo', w: 2.5, h: 3.5, minKB: 5, maxKB: 20 }),
      sign({ id: 'protean-signature', label: 'Protean signature', w: 4.5, h: 2, minKB: 2, maxKB: 10, tip: 'Sign in black ink inside the box area on white paper.' }),
      passport({ id: 'utiitsl-photo', label: 'UTIITSL photo', w: 213, h: 213, unit: 'px', dpi: 300, minKB: 5, maxKB: 30 }),
      sign({ id: 'utiitsl-signature', label: 'UTIITSL signature', w: 400, h: 200, unit: 'px', dpi: 600, minKB: 2, maxKB: 60 }),
    ],
    notes: ['The two agencies use different sizes. Pick the tab for the website you are applying on.', 'The Protean page for digital signature applications allows 20 KB for the photo and 10 KB for the signature. Its scan-based e-Sign route is reported to allow 50 KB each, so these files fit both.', 'The portals give only a maximum size. The small minimum here just avoids unreadable files.', 'Aadhaar-based e-KYC applications do not need these uploads.'],
  }),
  'passport-seva-photo-india': formTool({
    prefix: 'indian-passport',
    basis: 'Indian mission ICAO photo guidelines, late 2025',
    confirmed: 'Yes for 630 × 810 px, the white background and 80–85% face size. No for the 10–250 KB range.',
    site: 'passportindia.gov.in',
    slots: [passport({ w: 630, h: 810, unit: 'px', dpi: 457, minKB: 10, maxKB: 250, head: [0.8, 0.85], tip: 'Face straight to the camera, eyes open, mouth closed, no glasses, plain white background.' })],
    notes: ['Head and top of shoulders should fill 80–85% of the photo.', 'The 250 KB maximum comes from portal guides, not from the embassy notices.', 'Do not use beauty filters or edit your face. Heavily edited photos can be refused.'],
  }),
  'us-visa-photo-maker': formTool({
    prefix: 'us-visa',
    basis: 'US Department of State digital image requirements, 2026',
    confirmed: 'Yes for pixels, 240 KB, head height and the 20:1 compression ratio.',
    site: 'travel.state.gov',
    slots: [
      passport({
        w: 600, h: 600, unit: 'px', dpi: 300, minKB: 54, maxKB: 240, range: { minW: 600, minH: 600, maxW: 1200, maxH: 1200 }, head: [0.5, 0.69],
        tip: 'Square photo, 2 × 2 inches at 300 DPI. Head height 50–69% of the image, plain white or off-white background, no glasses.',
      }),
    ],
    notes: ['The photo must be taken within the last 6 months and in colour.', 'The compression ratio should be 20:1 or lower, which means at least about 54 KB at 600 × 600 px. Raise the minimum to match if you choose a larger size.', 'The US asks for unedited photos, so take the picture against a white wall instead of replacing the background.'],
  }),
  'uk-visa-photo-maker': formTool({
    prefix: 'uk-visa',
    basis: 'GOV.UK visa photo guidance, December 2026',
    confirmed: 'Yes for pixels, file size and background. The head guide is ours.',
    site: 'gov.uk',
    slots: [
      passport({
        w: 900, h: 1125, unit: 'px', dpi: 300, minKB: 50, maxKB: 6000, range: { minW: 600, minH: 750 }, head: [0.6, 0.7], bgColor: '#ececea',
        tip: 'Show your whole head and the top of your shoulders against a plain, light background that contrasts with you.',
      }),
    ],
    notes: ['JPG between 50 KB and 6 MB, at least 600 × 750 px, not mirrored.', 'The head guide is a sensible framing aid. GOV.UK does not give a head size in numbers for digital visa photos.'],
  }),
  'schengen-visa-photo-maker': formTool({
    prefix: 'schengen-visa',
    basis: '35 × 45 mm visa photo rules published by Schengen consulates, 2026',
    confirmed: 'Yes for the size and the 32–36 mm face height, against Spanish and German consulate pages. The KB limit is only a default.',
    site: 'the consulate or visa centre website',
    slots: [
      passport({ w: 35, h: 45, unit: 'mm', dpi: 600, minKB: 10, maxKB: 500, head: [0.71, 0.8], bgColor: '#f4f4f2', tip: 'Head height 32–36 mm (about 70–80% of the photo), light plain background, neutral expression.' }),
    ],
    notes: ['Most consulates want printed photos, so the size in mm matters more than the KB. Print at 100% scale.', 'There is no single KB limit for all countries. 500 KB is a practical default for online forms.', 'To print several copies on one sheet, use the Passport Photo Maker.'],
  }),
  'canada-visa-photo-maker': formTool({
    prefix: 'canada-visa',
    basis: 'IRCC visa photo page and IRCC online photo sizes, December 2026',
    confirmed: 'Yes for 35 × 45 mm and the 31–36 mm head. The pixel and KB values come from other IRCC applications.',
    site: 'canada.ca',
    slots: [
      passport({ w: 840, h: 1080, unit: 'px', dpi: 600, minKB: 60, maxKB: 240, range: { minW: 420, minH: 540 }, head: [0.69, 0.8], tip: 'Head height from chin to crown 31–36 mm on a 35 × 45 mm photo, taken within the last 6 months.' }),
    ],
    notes: ['The visa photo page gives the size in mm only. The 420 × 540 px minimum and about 240 KB come from IRCC pages for other online applications, which allow up to 4 MB.', 'Canadian passport and permanent resident photos use a different size (50 × 70 mm).'],
  }),
  'signature-resizer': formTool({
    prefix: 'resized',
    slots: [
      sign({
        w: 140, h: 60, unit: 'px', minKB: 10, maxKB: 20,
        quick: [
          { label: '140 × 60 px, 10–20 KB', w: 140, h: 60, unit: 'px', dpi: 200, minKB: 10, maxKB: 20 },
          { label: '3.5 × 1.5 cm, 4–30 KB', w: 3.5, h: 1.5, unit: 'cm', dpi: 200, minKB: 4, maxKB: 30 },
          { label: '6 × 2 cm, 10–20 KB', w: 6, h: 2, unit: 'cm', dpi: 200, minKB: 10, maxKB: 20 },
          { label: '4 × 2 cm, 10–50 KB', w: 4, h: 2, unit: 'cm', dpi: 200, minKB: 10, maxKB: 50 },
          { label: '400 × 200 px, up to 60 KB', w: 400, h: 200, unit: 'px', dpi: 600, minKB: 0, maxKB: 60 },
          { label: '300 × 80 px, up to 100 KB', w: 300, h: 80, unit: 'px', dpi: 200, minKB: 0, maxKB: 100 },
        ],
      }),
    ],
    notes: ['The crop jumps to the ink automatically. Drag the box if the photo has other marks on it.', 'Cleaning the paper removes shadows and makes the file smaller, so more quality fits in the KB limit.'],
  }),
  'thumb-impression-resizer': formTool({
    prefix: 'resized',
    slots: [
      thumb({
        file: 'thumb-impression',
        quick: [
          { label: '240 × 240 px, 20–50 KB', w: 240, h: 240, unit: 'px', dpi: 200, minKB: 20, maxKB: 50 },
          { label: '3 × 3 cm, 20–50 KB', w: 3, h: 3, unit: 'cm', dpi: 200, minKB: 20, maxKB: 50 },
          { label: '3.5 × 1.5 cm, 10–50 KB', w: 3.5, h: 1.5, unit: 'cm', dpi: 300, minKB: 10, maxKB: 50 },
          { label: '900 × 600 px, 10–200 KB (all fingers)', w: 900, h: 600, unit: 'px', dpi: 150, minKB: 10, maxKB: 200 },
        ],
      }),
    ],
    notes: ['Most forms ask for the left thumb. Press once, lightly, so the ridges stay visible.', 'If the ink looks like a solid blot, take a new impression. Resizing cannot bring the ridges back.'],
  }),
  'photo-with-name-date': formTool({
    prefix: 'photo',
    slots: [
      passport({
        file: 'photo-with-name-date', strip: true, dpi: 300, minKB: 20, maxKB: 50, whiteBg: false,
        quick: [
          { label: '3.5 × 4.5 cm, 20–50 KB', w: 3.5, h: 4.5, unit: 'cm', dpi: 300, minKB: 20, maxKB: 50 },
          { label: '3.5 × 4.5 cm, 10–200 KB', w: 3.5, h: 4.5, unit: 'cm', dpi: 300, minKB: 10, maxKB: 200 },
          { label: '200 × 230 px, 20–50 KB', w: 200, h: 230, unit: 'px', dpi: 200, minKB: 20, maxKB: 50 },
          { label: '700 × 900 px, 20–200 KB', w: 700, h: 900, unit: 'px', dpi: 300, minKB: 20, maxKB: 200 },
          { label: '4 × 6 in postcard, 10–200 KB', w: 600, h: 900, unit: 'px', dpi: 150, minKB: 10, maxKB: 200 },
        ],
      }),
    ],
    notes: ['The strip is part of the final size, so the image still matches the pixels your form asks for.', 'Enter the date the photo was taken, not the date you apply, unless the notice says otherwise.', 'Add this strip only if your form asks for it. Some forms reject photos with text.'],
  }),
});
