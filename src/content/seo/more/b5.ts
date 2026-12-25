import type { SeoFile } from '../types';

export default {
  'ugc-net-photo-signature-resizer': {
    faq: [
      { q: 'Does the photo have to be on a white background?', a: 'Yes, the bulletin asks for a white background. If your wall is plain but coloured, use Replace plain background, then check the edges of the hair.' },
      { q: 'What is the signature size for the UGC NET form?', a: 'The December 2026 bulletin allows 10 to 50 KB in JPG. Aim for 10 to 30 KB, because the June 2026 bulletin also mentioned a 30 KB maximum in one place.' },
    ],
    more: [
      {
        h: 'UGC NET photo size in KB, cm and pixels',
        p: [
          'NTA fixes the KB range and the JPG format. The centimetre size is the shape most candidates use, not a rule in the bulletin, so a photo of a slightly different shape is not wrong.',
          'If the ready signature is under 10 KB, the page adds an invisible comment to the file to reach the minimum. The picture stays the same.',
        ],
        table: {
          head: ['File', 'Size here', 'At 300 DPI', 'File size'],
          rows: [
            ['Photo', '3.5 × 4.5 cm', '413 × 531 px', '10 to 200 KB'],
            ['Signature', '3.5 × 1.5 cm', '413 × 177 px', '10 to 50 KB'],
          ],
        },
      },
    ],
  },
  'uk-visa-photo-maker': {
    faq: [
      { q: 'What background does the UK accept?', a: 'GOV.UK asks for a plain, light-coloured background that contrasts clearly with you. It does not have to be pure white.' },
      { q: 'Can I use a photo taken with my phone for a UK visa?', a: 'Yes, if it is sharp and larger than 600 × 750 pixels after cropping. Ask someone else to take it with the back camera, which has more detail than the selfie camera and does not mirror the picture.' },
    ],
    more: [
      {
        h: 'UK visa photo size and file limits',
        p: [
          'The check table beside your result compares the pixels and KB of your file with these limits.',
        ],
        table: {
          head: ['Item', 'GOV.UK limit', 'What you get here'],
          rows: [
            ['Pixels', 'At least 600 × 750', '900 × 1125'],
            ['Shape', 'Taller than wide', '4 wide to 5 high'],
            ['File size', '50 KB to 6 MB', 'Set by Min KB and Max KB'],
            ['Background', 'Plain and light', 'Light grey if you replace it'],
            ['Mirrored selfie', 'Not allowed', 'Not corrected, take it again'],
          ],
        },
      },
      {
        h: 'Why UK visa photos get rejected',
        p: [
          'Front cameras on many phones save a mirrored picture, and the upload page may refuse it. Writing on a shirt or a wall that reads backwards gives it away. Shadows behind the head, a white shirt on a white wall and hair covering the eyes are the other usual causes, so take the photo a step away from the wall in daylight.',
        ],
      },
    ],
  },
  'upsc-photo-signature-resizer': {
    faq: [
      { q: 'Can this tool copy my signature three times?', a: 'No. UPSC wants three signatures written by hand. Sign three times on one sheet, scan it, and the tool will crop and resize the whole group.' },
      { q: 'What is the photo size in KB for the UPSC form?', a: 'Between 20 and 200 KB in JPG, according to guides that quote the 2026 instructions. Compare it with the instructions on upsconline.nic.in before you upload, since the limits can change with each notice.' },
    ],
    more: [
      {
        h: 'UPSC photo and signature size',
        p: [
          'For the signature, lay plain white paper over a ruled sheet as a guide, sign three times and photograph it from straight above. Leave space between the signatures so that strokes from one do not touch the next. The page then finds the ink and crops all three as one block.',
        ],
        table: {
          head: ['File name', 'Pixels here', 'File size', 'Pixel limits'],
          rows: [
            ['photo.jpg', '700 × 900', '20 to 200 KB', 'None given'],
            ['signature.jpg', '450 × 500', '20 to 100 KB', '350 to 500 px a side'],
          ],
        },
      },
    ],
  },
  'us-visa-photo-maker': {
    faq: [
      { q: 'Can I wear glasses in a US visa photo?', a: 'No. Glasses have not been allowed since November 2016, except in rare medical cases with a signed statement.' },
      { q: 'Can I wear a turban or hijab in the photo?', a: 'Yes, head coverings worn every day for religious reasons are allowed. The whole face must be visible from chin to forehead, and the covering must not throw a shadow on it.' },
    ],
    more: [
      {
        h: 'US visa photo head size in pixels',
        p: [
          'On the printed 2 × 2 inch photo the head must measure 1 to 1⅜ inches from chin to the top of the hair. That is 50 to 69% of the picture, so the same rule can be written in pixels.',
        ],
        table: {
          head: ['Photo side', 'Smallest head', 'Largest head', 'Minimum file at 20:1'],
          rows: [
            ['600 px', '300 px', '414 px', '54 KB'],
            ['900 px', '450 px', '621 px', '122 KB'],
            ['1200 px', '600 px', '828 px', '216 KB'],
          ],
        },
      },
      {
        h: 'Why larger is not safer',
        p: [
          'A 1200 px photo has to be at least 216 KB to stay within the 20:1 compression limit, yet the form refuses anything above 240 KB. That leaves a very narrow band. At 600 px any file from 54 to 240 KB passes, so the smaller size is easier to get right.',
        ],
      },
    ],
  },
  'join-photo-signature': {
    faq: [
      { q: 'Can I add my name between the photo and signature?', a: 'Yes. Turn on Add name and date. In the stacked layout the strip goes between the photo and the signature.' },
      { q: 'Can I add both files in one go?', a: 'Yes. Select the photo first and the signature second, then drop them together on the first box. The page treats the first file as the photo and the second as the signature.' },
    ],
    more: [
      {
        h: 'How the 420 × 700 px image is divided',
        p: [
          'Photo share decides how much of the height belongs to the photo. The signature is then centred in what is left and never stretched. Turning on Add name and date takes 12% of the height first, so both parts shrink a little.',
        ],
        table: {
          head: ['Photo share', 'Photo area', 'Signature area'],
          rows: [
            ['70%', '420 × 490 px', '420 × 210 px'],
            ['76%', '420 × 532 px', '420 × 168 px'],
            ['80%', '420 × 560 px', '420 × 140 px'],
          ],
        },
      },
      {
        h: 'When the form gives sizes in cm',
        p: [
          'Multiply centimetres by the DPI and divide by 2.54. A box of 3.5 × 6 cm at 200 DPI is 276 × 472 pixels. If the notice does not mention a DPI, 200 is a common choice for scanned form images.',
        ],
      },
    ],
  },
  'pdf-size-for-forms': {
    faq: [
      { q: 'My text looks blurry at 100 KB. What can I do?', a: 'Try Greyscale or Clean scan, crop away empty borders before adding the image, and put fewer pages in the file. Several colour pages rarely stay clear at 100 KB.' },
      { q: 'Can I use a PDF as the input?', a: 'No, this page takes pictures such as JPG, PNG, WebP or HEIC. If your scan is already a PDF, use Compress PDF, or turn the pages into images first and add those here.' },
    ],
    more: [
      {
        h: 'KB available per page',
        p: [
          'The limit is shared by all pages, so every extra certificate takes away sharpness from the others. This is the room each page has after the PDF’s own overhead is taken off.',
        ],
        table: {
          head: ['PDF limit', '1 page', '2 pages', '5 pages'],
          rows: [
            ['100 KB', '98 KB', '49 KB', '19 KB'],
            ['300 KB', '298 KB', '149 KB', '59 KB'],
            ['500 KB', '498 KB', '249 KB', '99 KB'],
          ],
        },
      },
      {
        h: 'Which resolution you end up with',
        p: [
          'The tool starts at 200 DPI, or 150 DPI for more than 12 pages, and steps down only when the JPEG quality would fall below 45%. The Resolution figure in the result tells you where it stopped. Printed text stays easy to read at 100 DPI and above. Below 85 DPI you see a warning, so open the file and check the smallest print.',
        ],
      },
    ],
  },
  'gst-calculator': {
    title: 'GST Calculator: Add or Remove GST, CGST and SGST',
    steps: [
      'Type the price in Amount (₹). For several units, also fill in Quantity.',
      'Under The amount is, choose Before GST (add GST) or GST-inclusive (remove GST).',
      'Pick the GST rate, or Custom for a rate that is not listed.',
      'Choose Within state or Other state to see CGST and SGST or IGST, then copy the summary line.',
    ],
    more: [
      {
        h: 'GST inside common MRP prices',
        p: [
          'A frequent mistake is to take 18% off the final price. 18% of ₹1,180 is ₹212.40, but the tax in it is only ₹180, because the rate applies to the lower base price. The share of tax in an inclusive price is rate ÷ (100 + rate): 15.25% of the price at 18% GST and 4.76% at 5% GST.',
        ],
        table: {
          head: ['Price with GST', 'Tax at 5%', 'Tax at 18%', 'Tax at 40%'],
          rows: [
            ['₹100', '₹4.76', '₹15.25', '₹28.57'],
            ['₹500', '₹23.81', '₹76.27', '₹142.86'],
            ['₹999', '₹47.57', '₹152.39', '₹285.43'],
            ['₹1,180', '₹56.19', '₹180.00', '₹337.14'],
            ['₹5,000', '₹238.10', '₹762.71', '₹1,428.57'],
            ['₹10,000', '₹476.19', '₹1,525.42', '₹2,857.14'],
          ],
        },
      },
    ],
  },
  'electricity-bill-india': {
    steps: [
      'Choose Units or Meter readings under Usage from and type the figures from your meter.',
      'Replace the example Monthly slabs with the ones on your bill, one per line, such as 100 = 4.00, and end with above = rate.',
      'Set Sanctioned load, Fixed charge, Fuel or power adjustment and Electricity duty from the same bill.',
      'Read the Bill breakdown and the Cost of the next unit.',
    ],
    faq: [
      { q: 'What is a telescopic tariff?', a: 'Each part of your usage is billed at the rate of its own slab, so only the units above a limit cost more. In a non-telescopic tariff, crossing a limit moves all units to the higher rate.' },
      { q: 'How many units does an appliance use?', a: 'Multiply the watts by the hours and divide by 1,000. A 1,500 W geyser used for one hour takes 1.5 units, and a 75 W fan running 10 hours takes 0.75 units.' },
    ],
    more: [
      {
        h: 'What each extra 100 units costs',
        p: [
          'This table uses the example slabs already in the form: ₹4 up to 100 units, ₹5.50 up to 200, ₹7 up to 400 and ₹8 above. It includes a 3 kW fixed charge, 20 paise fuel adjustment and 6% duty.',
          'The last column shows the same usage when all units move to the highest slab reached. Unit number 201 then adds more than ₹300 on its own.',
        ],
        table: {
          head: ['Units', 'Telescopic', 'Per unit', 'All at top slab'],
          rows: [
            ['100', '₹604', '₹6.04', '₹604'],
            ['200', '₹1,208', '₹6.04', '₹1,367'],
            ['300', '₹1,972', '₹6.57', '₹2,449'],
            ['400', '₹2,735', '₹6.84', '₹3,212'],
            ['500', '₹3,604', '₹7.21', '₹4,505'],
          ],
        },
      },
    ],
  },
  'hindu-calendar-date': {
    steps: [
      'Under Convert from, choose Gregorian or Saka.',
      'Pick the Gregorian date, or enter the Saka year, Saka month and Day.',
      'Read the Saka date, the weekday and both Vikram Samvat years.',
      'Scroll to the month table to see when each month of that Saka year begins.',
    ],
    faq: [
      { q: 'What is the difference between Saka and Vikram Samvat?', a: 'The Saka year is 78 behind the Gregorian year after 22 March and is used on official Indian documents. Vikram Samvat is about 57 years ahead and starts on a lunar date in Chaitra, or in Kartika in Gujarat.' },
      { q: 'Which Saka year is it now?', a: 'Saka 1948 runs from 22 March 2026 to 21 March 2027. Saka 1949 begins on 22 March 2027.' },
      { q: 'Does this tool show the tithi?', a: 'No. A tithi depends on the positions of the moon and the sun and on sunrise at your place, so look it up in a panchang.' },
    ],
    more: [
      {
        h: 'Well-known dates in the Saka calendar',
        p: [
          'Independence Day falls on 24 Shravana every year, because Saka months are tied to the solar year.',
        ],
        table: {
          head: ['Date', 'Saka date', 'Vikram Samvat (north)'],
          rows: [
            ['15 August 1947', '24 Shravana 1869', '2004'],
            ['26 January 1950', '6 Magha 1871', '2006'],
            ['26 January 2026', '6 Magha 1947', '2082'],
            ['15 August 2026', '24 Shravana 1948', '2083'],
            ['2 October 2026', '10 Ashvina 1948', '2083'],
          ],
        },
      },
      {
        h: 'Length of the Saka months',
        p: [
          'The year starts with Chaitra on 22 March. Chaitra has 30 days, the next five months from Vaisakha to Bhadra have 31 each, and the last six from Ashvina to Phalguna have 30. In a leap year Chaitra also has 31 days and begins on 21 March, so the later months still start on the same dates.',
        ],
      },
    ],
  },
  'bigha-to-acre': {
    title: 'Bigha to Acre Converter: UP, Bihar, Gujarat',
    steps: [
      'Choose your State. The size of the bigha changes with it.',
      'Pick Bigha to Acre or Acre to Bigha.',
      'Type the Area, and the Total price if you want the rate per bigha and per acre.',
      'Use Quick reference for round figures from 1 to 100.',
    ],
    faq: [
      { q: 'How many bigha make 1 acre?', a: 'It depends on the state: 1.6 bigha in Uttar Pradesh and Bihar, 2.5 in Gujarat, about 3 in West Bengal and Assam, and 5 in Himachal Pradesh.' },
      { q: 'What is the difference between pucca and kachcha bigha?', a: 'Both names are used side by side in some districts. In Rajasthan the pucca bigha here is 27,225 sq ft and the kachcha bigha is 17,424 sq ft, so ask which one the seller means.' },
    ],
    more: [
      {
        h: 'Bigha to acre in each state',
        p: [
          'A “bigha” in a sale advert means little until you know the state. Ten bigha is 6.25 acres in Uttar Pradesh but only 2 acres in Himachal Pradesh, so compare plots by square feet.',
        ],
        table: {
          head: ['State', '1 bigha in sq ft', '5 bigha', 'Bigha in 1 acre'],
          rows: [
            ['Uttar Pradesh, Bihar', '27,225', '3.125 acres', '1.6'],
            ['Gujarat', '17,424', '2 acres', '2.5'],
            ['West Bengal, Assam', '14,400', '1.653 acres', '3.025'],
            ['Madhya Pradesh', '12,000', '1.377 acres', '3.63'],
            ['Punjab, Haryana', '9,072', '1.041 acres', '4.802'],
            ['Himachal Pradesh', '8,712', '1 acre', '5'],
            ['Uttarakhand', '6,804', '0.781 acre', '6.402'],
          ],
        },
      },
    ],
  },
  'cent-to-square-feet': {
    title: 'Cent to Square Feet: 1 Cent = 435.6 Sq Ft',
    steps: [
      'Choose Cent to Square feet or Square feet to Cent.',
      'Type the Area, for example 5.',
      'Add the Total price to get the rate per cent and per sq ft.',
      'Read square metres, square yards and acres in the same result.',
    ],
    faq: [
      { q: 'How many square feet are in 1 cent?', a: 'One cent is 435.6 square feet, which is one hundredth of an acre. A 5 cent plot is 2,178 square feet.' },
      { q: 'How many cents make an acre?', a: 'One hundred. Half an acre is 50 cents and a quarter acre is 25 cents, or 10,890 sq ft.' },
      { q: 'How do I turn a price per cent into a price per sq ft?', a: 'Divide it by 435.6. A rate of ₹5,00,000 per cent is about ₹1,148 per sq ft.' },
    ],
    more: [
      {
        h: 'Cent to sq ft and sq m table',
        p: [
          'To convert in your head, multiply the cents by 435 and add a little. Going back, divide the square feet by 435.6: a 1,200 sq ft site is 2.75 cents and a 2,400 sq ft ground is 5.51 cents.',
        ],
        table: {
          head: ['Cents', 'Square feet', 'Square metres', 'Square yards'],
          rows: [
            ['1', '435.6', '40.47', '48.4'],
            ['2', '871.2', '80.94', '96.8'],
            ['3', '1,306.8', '121.41', '145.2'],
            ['4', '1,742.4', '161.87', '193.6'],
            ['5', '2,178', '202.34', '242'],
            ['6', '2,613.6', '242.81', '290.4'],
            ['8', '3,484.8', '323.75', '387.2'],
            ['10', '4,356', '404.69', '484'],
            ['20', '8,712', '809.37', '968'],
            ['50', '21,780', '2,023.43', '2,420'],
          ],
        },
      },
    ],
  },
  'gunta-to-acre': {
    title: 'Gunta to Acre and Square Feet Converter',
    steps: [
      'Choose Gunta to Acre or Acre to Gunta.',
      'Type the Area. For 2 acres 15 gunta enter 95 gunta.',
      'Add the Total price if you want the rate per gunta, per acre and per sq ft.',
      'Check the square metres and hectares in the result against your land record.',
    ],
    faq: [
      { q: 'How many square feet are in 1 gunta?', a: 'One gunta is 1,089 square feet, or 121 square yards. It measures 33 feet by 33 feet.' },
      { q: 'How many gunta make a hectare?', a: 'About 98.84. One hectare is 2.471 acres, and each acre has 40 gunta.' },
      { q: 'Is a guntha the same as a gunta?', a: 'Yes. Guntha is the usual spelling in Maharashtra, and both words mean the same 1,089 sq ft.' },
    ],
    more: [
      {
        h: 'Reading 2-15 in a land record',
        p: [
          'Records in Karnataka and Maharashtra often write an area as acre-gunta, so 2-15 is 2 acres and 15 gunta, not 2.15 acres. Multiply the acres by 40 and add the gunta: 2 × 40 + 15 = 95 gunta, which is 2.375 acres.',
        ],
        table: {
          head: ['Gunta', 'Acre', 'Square feet', 'Square metres'],
          rows: [
            ['1', '0.025', '1,089', '101.17'],
            ['2', '0.05', '2,178', '202.34'],
            ['5', '0.125', '5,445', '505.86'],
            ['10', '0.25', '10,890', '1,011.71'],
            ['15', '0.375', '16,335', '1,517.57'],
            ['20', '0.5', '21,780', '2,023.43'],
            ['40', '1', '43,560', '4,046.86'],
          ],
        },
      },
    ],
  },
  'land-area-converter-india': {
    steps: [
      'Choose your state under State for local units.',
      'Type the Area and pick the From and To units.',
      'Press the swap button to turn the conversion around.',
      'Use All units for the same area in every measure, and CSV to save the list.',
    ],
    faq: [
      { q: 'Why is a bigha different in each state?', a: 'Bigha is a traditional unit that was never made uniform. It is commonly 27,225 sq ft in Uttar Pradesh and Bihar, 17,424 sq ft in Gujarat and 14,400 sq ft in West Bengal and Assam.' },
      { q: 'How many katha are in a bigha?', a: 'Twenty in Bihar, Jharkhand and West Bengal, but only five in Assam. A Bihar katha in the Patna measure is 1,361.25 sq ft and a West Bengal katha is 720 sq ft.' },
      { q: 'How many acres are in a hectare?', a: 'One hectare is 2.471 acres or 10,000 square metres.' },
    ],
    more: [
      {
        h: 'Size of common land units in India',
        p: [
          'These units are the same in every state. Bigha, katha, biswa, dhur and lecha are not, which is why they appear only after you choose a state.',
        ],
        table: {
          head: ['Unit', 'Square feet', 'Where it is used'],
          rows: [
            ['Gaj (square yard)', '9', 'Delhi, Haryana, Punjab, UP'],
            ['Marla', '272.25', 'Punjab, Haryana, Himachal'],
            ['Cent or decimal', '435.6', 'South and east India'],
            ['Gunta', '1,089', 'Karnataka, Telangana, Maharashtra'],
            ['Ground', '2,400', 'Chennai and nearby'],
            ['Kanal', '5,445', 'Punjab, Haryana, Jammu'],
            ['Acre', '43,560', 'All states'],
            ['Hectare', '1,07,639', 'Land records'],
          ],
        },
      },
    ],
  },
  'marla-to-square-feet': {
    title: 'Marla to Square Feet and Gaj Converter',
    steps: [
      'Pick the Marla size: Standard (272.25 sq ft), 225 or 250.',
      'Choose Marla to Square feet or the other direction.',
      'Type the Area and, if you like, the Total price.',
      'Read square yards for the size in gaj.',
    ],
    faq: [
      { q: 'How many square feet are in 5 marla?', a: 'With the standard marla of 272.25 sq ft, 5 marla is 1,361.25 sq ft. With a 225 sq ft marla it is 1,125 sq ft.' },
      { q: 'How many marla are in 1 kanal?', a: 'Twenty. With the standard marla a kanal is 5,445 sq ft or 605 gaj, and eight kanal make one acre.' },
      { q: 'How many gaj is 5 marla?', a: 'It is 151.25 gaj with the standard marla. Divide the square feet by 9 to get gaj.' },
    ],
    more: [
      {
        h: 'Marla to sq ft and gaj chart',
        p: [
          'On a 10 marla plot the difference between the standard and the 225 sq ft marla is 472.5 sq ft, or 52.5 gaj. Ask the seller for the length and width in feet and multiply them before you compare prices.',
        ],
        table: {
          head: ['Marla', 'Standard sq ft', 'Gaj', 'At 225 sq ft', 'At 250 sq ft'],
          rows: [
            ['1', '272.25', '30.25', '225', '250'],
            ['2', '544.5', '60.5', '450', '500'],
            ['3', '816.75', '90.75', '675', '750'],
            ['5', '1,361.25', '151.25', '1,125', '1,250'],
            ['7', '1,905.75', '211.75', '1,575', '1,750'],
            ['8', '2,178', '242', '1,800', '2,000'],
            ['10', '2,722.5', '302.5', '2,250', '2,500'],
            ['20', '5,445', '605', '4,500', '5,000'],
          ],
        },
      },
    ],
  },
  'car-loan-emi': {
    steps: [
      'Enter the On-road price and your Down payment.',
      'Type the Interest rate and set Rate type to Reducing or Flat, as quoted by the dealer.',
      'Choose the Tenure and the Processing fee.',
      'Compare Total interest and Total cost of vehicle, then open the Year-by-year repayment table.',
    ],
    faq: [
      { q: 'Why is a flat rate more expensive than it looks?', a: 'A flat rate charges interest on the full loan for the whole period, even though you repay part of it every month. A 7% flat rate over five years is roughly 12.5% on a reducing balance.' },
      { q: 'Is the loan given on the ex-showroom or the on-road price?', a: 'It depends on the lender. Some finance a share of the ex-showroom price only, so road tax and insurance come out of your pocket. Enter the full on-road price and put everything you pay yourself under Down payment.' },
    ],
    more: [
      {
        h: 'EMI on a ₹9.5 lakh car loan',
        p: [
          'Take a car costing ₹12 lakh on road with ₹2.5 lakh paid down, at 9% on a reducing balance. Going from three years to seven halves the EMI but adds almost ₹2 lakh of interest.',
        ],
        table: {
          head: ['Tenure', 'EMI', 'Total interest'],
          rows: [
            ['3 years', '₹30,210', '₹1,37,551'],
            ['5 years', '₹19,720', '₹2,33,226'],
            ['7 years', '₹15,285', '₹3,33,908'],
          ],
        },
      },
      {
        h: 'What a bigger down payment does',
        p: [
          'On the same car over five years, raising the down payment from ₹2.5 lakh to ₹4 lakh cuts the EMI from ₹19,720 to ₹16,607. Total interest falls from ₹2,33,226 to ₹1,96,401. The extra ₹1.5 lakh paid at the start therefore saves ₹36,825.',
        ],
      },
    ],
  },
  'education-loan-emi': {
    steps: [
      'Enter the Total loan amount and Interest rate.',
      'Set the Course length and the Extra moratorium after course.',
      'Choose the Repayment tenure and how the money is paid out under Disbursement.',
      'Try each choice under Interest during the moratorium and compare Total outgo.',
    ],
    faq: [
      { q: 'Does interest build up during the moratorium?', a: 'Yes, unless you qualify for an interest subsidy. Most Indian lenders charge simple interest during the course and grace period, then add it to the loan when EMIs begin.' },
      { q: 'Does it matter when the bank releases the money?', a: 'Yes. If the whole ₹10 lakh in the example were paid out on day one, moratorium interest would be ₹5,00,000 instead of ₹3,50,000. Ask for each year’s fee to be released only when it is due.' },
    ],
    more: [
      {
        h: '₹10 lakh education loan: three ways to handle interest',
        p: [
          'A four-year course plus 12 months, 10% interest, a quarter of the money paid out each year and ten years of EMIs give these results.',
          'Paying the simple interest while studying costs ₹3,50,000 over five years, a little at first and up to ₹8,333 a month once the full loan is out. It saves ₹2,05,033 in the end.',
        ],
        table: {
          head: ['During the course', 'EMI later', 'Total interest you pay'],
          rows: [
            ['Interest added to the loan', '₹17,840', '₹11,40,842'],
            ['You pay it monthly', '₹13,215', '₹9,35,809'],
            ['Covered by a subsidy', '₹13,215', '₹5,85,809'],
          ],
        },
      },
    ],
  },
  'emi-prepayment-calculator': {
    steps: [
      'Enter the Outstanding loan, Interest rate and Remaining tenure from your latest statement.',
      'Fill in One-time prepayment and the EMI number it is paid with, Extra every month or Extra once a year.',
      'Choose Shorten tenure or Lower EMI under After prepaying.',
      'Read Interest saved and Loan closes, and add a Prepayment charge if your lender has one.',
    ],
    faq: [
      { q: 'Should I reduce the EMI or the tenure after a prepayment?', a: 'Reducing the tenure saves more interest because you keep paying the same EMI on a smaller balance. Reducing the EMI is useful when you need more cash each month. The calculator shows the saving for both.' },
      { q: 'Is there a penalty for prepaying a home loan?', a: 'Banks and housing finance companies generally do not charge individuals for prepaying a floating-rate home loan. Fixed-rate and many personal or car loans can carry a charge, so check the loan agreement and enter it as a percentage.' },
    ],
    more: [
      {
        h: 'Interest saved on a ₹40 lakh loan',
        p: [
          'The loan here is ₹40 lakh at 8.5% with 18 years left and an EMI of ₹36,218. Every row keeps the EMI and shortens the tenure. The same ₹3 lakh saves more than three times as much in the first year as in the tenth.',
        ],
        table: {
          head: ['Prepayment', 'Interest saved', 'Closes early by'],
          rows: [
            ['₹3 lakh with EMI 12', '₹8,35,173', '2 yr 7 mo'],
            ['₹3 lakh with EMI 60', '₹5,33,857', '1 yr 11 mo'],
            ['₹3 lakh with EMI 120', '₹2,60,986', '1 yr 3 mo'],
            ['₹2,000 extra every month', '₹5,00,944', '2 yr'],
            ['₹5,000 extra every month', '₹10,32,669', '4 yr 3 mo'],
            ['₹35,000 extra once a year', '₹6,44,011', '2 yr 8 mo'],
          ],
        },
      },
    ],
  },
  'gold-loan-calculator': {
    steps: [
      'Enter the Net gold weight and choose the Purity.',
      'Type the 22K gold price your lender uses and keep Tiered under Loan-to-value limit.',
      'Fill in Loan needed, or leave it blank for the maximum.',
      'Set the Interest rate and Tenure, pick a Repayment style and compare the three in the table.',
    ],
    faq: [
      { q: 'How is gold valued for a loan?', a: 'Lenders use only the net gold weight, without stones, and adjust it for purity. They apply their own reference price, normally the lower of the 30-day average and the previous day’s price for 22 karat gold, so enter that rate for the closest estimate.' },
      { q: 'Can I get a loan on 18 karat jewellery?', a: 'Many lenders accept 18 to 22 karat ornaments. The value is scaled by purity, so 40 g of 18 karat counts as 32.7 g of 22 karat.' },
    ],
    more: [
      {
        h: 'Maximum loan for 10 g to 100 g of gold',
        p: [
          'The figures use 22 karat gold at an example price of ₹12,000 a gram. The loan per gram falls as the total rises, because the share allowed goes down from 85% to 75%.',
          'With everything repaid at the end of 12 months at 11%, the 40 g loan drops to ₹3,44,173, since interest has to fit under the same limit.',
        ],
        table: {
          head: ['Weight', 'Gold value', 'Maximum loan', 'Per gram'],
          rows: [
            ['10 g', '₹1,20,000', '₹1,02,000', '₹10,200'],
            ['20 g', '₹2,40,000', '₹2,04,000', '₹10,200'],
            ['40 g', '₹4,80,000', '₹3,84,000', '₹9,600'],
            ['80 g', '₹9,60,000', '₹7,20,000', '₹9,000'],
            ['100 g', '₹12,00,000', '₹9,00,000', '₹9,000'],
          ],
        },
      },
    ],
  },
  'home-loan-emi': {
    steps: [
      'Enter the Property value and your Down payment.',
      'Set the Interest rate and slide the Tenure from 1 to 30 years.',
      'Add your Monthly take-home income to see the EMI as a share of it.',
      'Check Loan to value, the EMI after a 1% rate rise and the Year-by-year repayment table.',
    ],
    faq: [
      { q: 'How much down payment do I need for a home loan?', a: 'Lenders can usually fund up to 90% of the property value for loans up to ₹30 lakh, 80% up to ₹75 lakh and 75% above that. You pay the rest, plus stamp duty and registration, yourself.' },
      { q: 'What is the EMI for a ₹50 lakh home loan?', a: 'At 8.5% it is ₹43,391 a month for 20 years. The total interest over that time is ₹54,13,879, more than the loan itself.' },
    ],
    more: [
      {
        h: 'Home loan EMI per lakh',
        p: [
          'Multiply the figure by your loan in lakhs. A ₹45 lakh loan at 8.5% for 20 years is 45 × ₹868, or about ₹39,060 a month.',
          'In the first year of that loan ₹3,79,064 goes to interest and only ₹89,560 reduces the loan. That is why the balance seems to stand still at the start.',
        ],
        table: {
          head: ['Rate', '10 years', '15 years', '20 years', '25 years', '30 years'],
          rows: [
            ['8%', '₹1,213', '₹956', '₹836', '₹772', '₹734'],
            ['8.5%', '₹1,240', '₹985', '₹868', '₹805', '₹769'],
            ['9%', '₹1,267', '₹1,014', '₹900', '₹839', '₹805'],
            ['9.5%', '₹1,294', '₹1,044', '₹932', '₹874', '₹841'],
            ['10%', '₹1,322', '₹1,075', '₹965', '₹909', '₹878'],
          ],
        },
      },
    ],
  },
  'personal-loan-emi': {
    steps: [
      'Enter the Loan amount and Interest rate, and slide the Tenure in months.',
      'Add the Processing fee and any Insurance or other charges deducted.',
      'Look at Amount you receive and Effective yearly rate.',
      'Use Compare tenures to weigh a lower EMI against more interest.',
    ],
    faq: [
      { q: 'What is the effective rate on a personal loan?', a: 'It is the yearly rate based on the money you really receive after fees. A 13% loan with a 2% fee plus GST over three years costs close to 14.7% a year.' },
      { q: 'Can I close a personal loan early?', a: 'Most lenders allow it after a few months, often with a foreclosure charge on the balance. Compare that charge with the interest still to be paid, which is shown in the lender’s repayment schedule.' },
    ],
    more: [
      {
        h: 'Same ₹3 lakh, two offers',
        p: [
          'Offer B advertises a lower rate and has the smaller EMI, yet it costs more, because a 4% fee is taken out of the money on day one. Judge offers by the last two rows.',
        ],
        table: {
          head: ['Over 36 months', 'Offer A', 'Offer B'],
          rows: [
            ['Advertised rate', '13%', '12%'],
            ['Processing fee', '1% + GST', '4% + GST'],
            ['EMI', '₹10,108', '₹9,964'],
            ['Money you receive', '₹2,96,460', '₹2,85,840'],
            ['Total cost', '₹67,435', '₹72,875'],
            ['Effective yearly rate', '13.83%', '15.4%'],
          ],
        },
      },
      {
        h: 'How the tenure changes the interest',
        p: [
          'On ₹3 lakh at 13%, interest is ₹21,542 over one year, ₹63,895 over three and ₹1,09,555 over five. The EMI falls from ₹26,795 to ₹10,108 and then ₹6,826, so the last two years lower the payment by only ₹3,282 a month.',
        ],
      },
    ],
  },
  'two-wheeler-loan-emi': {
    steps: [
      'Enter the On-road price of the bike or scooter and your Down payment.',
      'Type the rate and choose Flat if the dealer quoted a flat rate.',
      'Set the Tenure and the Processing fee.',
      'Read Equivalent reducing rate or Effective rate with fee, and the Total cost of vehicle.',
    ],
    faq: [
      { q: 'How can I lower my bike loan cost?', a: 'Pay a larger down payment, choose a shorter tenure and compare the effective rate with fees rather than the EMI alone. A longer tenure makes the EMI smaller but adds interest.' },
      { q: 'What is the EMI on a ₹95,000 bike loan?', a: 'At 11% on a reducing balance it is ₹4,428 for two years, ₹3,110 for three and ₹2,455 for four. Interest grows from ₹11,266 to ₹22,856 between the shortest and the longest.' },
    ],
    more: [
      {
        h: 'Flat rate to reducing rate for 3 years',
        p: [
          'Dealers like to quote the flat figure because it looks small. The table shows what it means on a ₹95,000 loan over 36 months. As a rough check, multiply a flat rate by 1.8. Ask the dealer to write down which of the two rates is meant.',
        ],
        table: {
          head: ['Flat rate', 'Real reducing rate', 'EMI', 'Interest'],
          rows: [
            ['6%', '11.08%', '₹3,114', '₹17,100'],
            ['7%', '12.83%', '₹3,193', '₹19,950'],
            ['8%', '14.55%', '₹3,272', '₹22,800'],
            ['9%', '16.24%', '₹3,351', '₹25,650'],
            ['10%', '17.92%', '₹3,431', '₹28,500'],
            ['12%', '21.2%', '₹3,589', '₹34,200'],
          ],
        },
      },
    ],
  },
  'gold-price-calculator': {
    steps: [
      'Type the Gold rate and choose what it is for under Rate is per and Rate is for.',
      'Pick the Jewellery purity and enter the Net gold weight.',
      'Set the Making charge type and Making charge, then add wastage, stones or a discount from the bill.',
      'Compare each line of the Bill breakdown with the shop’s bill.',
    ],
    faq: [
      { q: 'How is the 22 karat price found from the 24 karat rate?', a: 'Multiply the 24 karat rate by 22 ÷ 24, which is about 91.67%. If the 24 karat rate is ₹1,30,000 for 10 grams, 22 karat is about ₹1,19,167.' },
      { q: 'Is GST charged on making charges?', a: 'Yes. When the jeweller sells you a finished piece, 3% GST applies to the gold and the making charge together. Hallmarking is a small separate fee per piece.' },
    ],
    more: [
      {
        h: 'Price of 10 g of 22K jewellery',
        p: [
          'With 24 karat at ₹1,30,000 for 10 grams and 10% making, the metal is ₹1,19,167 and making is ₹11,917. GST of 3% on both is ₹3,933, and ₹53 hallmarking brings the bill to ₹1,35,069. You pay 13.3% more than the gold is worth.',
        ],
      },
      {
        h: 'Hallmark number and share of gold',
        p: [
          'The number stamped on the piece is the purity in parts per thousand. Rates below follow from the same ₹13,000 a gram for 24 karat.',
        ],
        table: {
          head: ['Karat', 'Hallmark', 'Rate per gram'],
          rows: [
            ['24K', '999', '₹13,000.00'],
            ['22K', '916', '₹11,916.67'],
            ['20K', '833', '₹10,833.33'],
            ['18K', '750', '₹9,750.00'],
            ['14K', '585', '₹7,583.33'],
            ['9K', '375', '₹4,875.00'],
          ],
        },
      },
    ],
  },
  'silver-price-calculator': {
    steps: [
      'Enter the Silver rate and choose per 1 kilogram, 100 grams, 10 grams or 1 gram.',
      'Pick the Purity stamped on the item and type the Weight in grams, kg or tola.',
      'Set the Making charge type and amount.',
      'Read Amount to pay and Final cost per gram.',
    ],
    faq: [
      { q: 'What does 925 silver mean?', a: 'It is 92.5% pure silver mixed with another metal, usually copper, to make it stronger. It is also called sterling silver.' },
      { q: 'Does a shop pay the full rate for old silver?', a: 'Usually not. Many shops weigh the item, test the purity and pay for the metal only, so making charges and GST are lost. Ask for the purity and the deduction before you hand it over.' },
    ],
    more: [
      {
        h: 'What 100 g of silver is worth by purity',
        p: [
          'The table assumes ₹1,50,000 a kilogram for 999 silver, before making and GST. Pure 999 is too soft for most jewellery, so chains and rings are usually 925, while coins and bars are 999.',
          'A 100 g item in 925 with 12% making comes to ₹13,889 for the metal, ₹1,667 for making and ₹467 GST, ₹16,022 in all.',
        ],
        table: {
          head: ['Stamp', 'Pure silver in 100 g', 'Metal value'],
          rows: [
            ['999', '99.9 g', '₹15,000'],
            ['970', '97 g', '₹14,565'],
            ['925', '92.5 g', '₹13,889'],
            ['900', '90 g', '₹13,514'],
            ['835', '83.5 g', '₹12,538'],
            ['800', '80 g', '₹12,012'],
          ],
        },
      },
    ],
  },
  'tola-gram-converter': {
    title: 'Tola to Gram Converter: 1 Tola = 11.6638 g',
    steps: [
      'Type a number under Value.',
      'Choose the From unit, such as Tola (11.6638 g), and the To unit, such as Grams (g).',
      'Press the swap button to convert grams back to tola.',
      'Read the same weight in masha, ratti, sovereign and ounces in the table below.',
    ],
    faq: [
      { q: 'How many grams are in 1 tola of gold?', a: 'The standard tola is 11.6638 grams. Some sellers round it to 10 grams, so ask for the weight in grams on the bill.' },
      { q: 'How many tola is 10 grams of gold?', a: 'It is 0.8574 tola. A 10 gram coin is therefore about 1.66 grams lighter than one true tola.' },
      { q: 'How many tola make 1 kg?', a: 'One kilogram is 85.735 tola.' },
    ],
    more: [
      {
        h: 'Tola to gram chart for gold',
        p: [
          'The third column shows how far the rounded 10 gram tola is off. On five tola the gap is 8.319 g, a large sum at gold prices.',
          'One tola has 12 masha or 96 ratti, and 100 grams is 8.5735 tola.',
        ],
        table: {
          head: ['Tola', 'Grams', 'If rounded to 10 g'],
          rows: [
            ['½', '5.832', '5'],
            ['1', '11.664', '10'],
            ['2', '23.328', '20'],
            ['3', '34.991', '30'],
            ['4', '46.655', '40'],
            ['5', '58.319', '50'],
            ['10', '116.638', '100'],
            ['20', '233.276', '200'],
            ['25', '291.595', '250'],
            ['50', '583.190', '500'],
            ['100', '1,166.380', '1,000'],
          ],
        },
      },
    ],
  },
  'atal-pension-calculator': {
    title: 'Atal Pension Yojana (APY) Calculator and Chart',
    steps: [
      'Slide Age when joining between 18 and 40.',
      'Choose the Monthly pension from age 60, from ₹1,000 to ₹5,000.',
      'Read the Monthly contribution, Total you pay and the quarterly and half-yearly amounts.',
      'Find your row in the Monthly contribution table. Use the override field if your bank quotes another figure.',
    ],
    faq: [
      { q: 'Who can join Atal Pension Yojana?', a: 'Indian citizens aged 18 to 40 with a bank or post office savings account. Since 1 October 2022, people who are or have been income-tax payers cannot open a new account.' },
      { q: 'Can I change the pension amount later?', a: 'Yes, you can raise or lower the pension slab once in a financial year during the paying years. Your bank or post office works out the difference in contribution.' },
    ],
    more: [
      {
        h: 'APY contribution for a ₹5,000 pension',
        p: [
          'Waiting is costly. Joining at 40 instead of 18 means a payment nearly seven times as large each month, and you pay in over three times as much for the same pension.',
          'After the subscriber and the spouse have both died, the nominee receives the corpus, about ₹8.5 lakh for this pension.',
        ],
        table: {
          head: ['Joining age', 'Per month', 'Years to pay', 'Total paid'],
          rows: [
            ['18', '₹210', '42', '₹1,05,840'],
            ['25', '₹376', '35', '₹1,57,920'],
            ['30', '₹577', '30', '₹2,07,720'],
            ['35', '₹902', '25', '₹2,70,600'],
            ['40', '₹1,454', '20', '₹3,48,960'],
          ],
        },
      },
    ],
  },
  'kisan-vikas-patra-calculator': {
    title: 'Kisan Vikas Patra (KVP) Calculator',
    steps: [
      'Enter the Investment in multiples of ₹100, from ₹1,000.',
      'Check the Interest rate printed for the current quarter and correct it if needed.',
      'Choose the Purchase date.',
      'Read Matures on and Earliest encashment, and the value every six months in the table.',
    ],
    faq: [
      { q: 'Can I take money out of KVP before maturity?', a: 'Yes, after 2 years and 6 months. Earlier closure is allowed only in cases such as the death of the holder or a court order.' },
      { q: 'Is there a maximum limit for KVP?', a: 'There is no upper limit. The minimum is ₹1,000, and PAN details are needed for large amounts.' },
    ],
    more: [
      {
        h: 'KVP value over the years for ₹1 lakh',
        p: [
          'At 7.5% the certificate doubles in 115 months, which is 9 years and 7 months. Any amount scales the same way: ₹25,000 becomes ₹50,000 on the same day.',
        ],
        table: {
          head: ['Held for', 'Approximate value', 'Gain'],
          rows: [
            ['2 years 6 months', '₹1,19,818', '₹19,818'],
            ['4 years', '₹1,33,547', '₹33,547'],
            ['5 years', '₹1,43,563', '₹43,563'],
            ['7 years', '₹1,65,905', '₹65,905'],
            ['9 years', '₹1,91,724', '₹91,724'],
            ['9 years 7 months', '₹2,00,000', '₹1,00,000'],
          ],
        },
      },
      {
        h: 'Why the period changes with the rate',
        p: [
          'The government fixes the number of months rather than letting you count compound interest. Certificates bought at 7.2% took 120 months and those at 6.9% took 124. Your own certificate keeps the period of the day you bought it, even when the rate for new buyers moves.',
        ],
      },
    ],
  },
  'nsc-calculator': {
    title: 'NSC Calculator: Maturity and Yearly Interest',
    steps: [
      'Enter the Investment in multiples of ₹100.',
      'Check the Interest rate and choose the Purchase date.',
      'Pick your Tax slab for 80C estimate.',
      'Copy the yearly interest from Yearly accrual when you fill in your return.',
    ],
    faq: [
      { q: 'Is NSC interest taxable?', a: 'Yes, it is taxed at your slab rate. In the old regime, interest of the first four years counts as reinvested and can be claimed under 80C within the ₹1.5 lakh limit. The fifth-year interest cannot.' },
      { q: 'Can I withdraw NSC before five years?', a: 'Normally no. It can be closed early after the death of the holder, on a court order or when a pledged certificate is forfeited. Banks do accept NSC as security for a loan.' },
    ],
    more: [
      {
        h: 'NSC maturity value after 5 years',
        p: [
          'Interest is added once a year, so the value grows by a factor of 1.077 five times at a rate of 7.7%.',
        ],
        table: {
          head: ['Invested', 'You get back', 'Interest'],
          rows: [
            ['₹1,000', '₹1,449', '₹449'],
            ['₹10,000', '₹14,490', '₹4,490'],
            ['₹50,000', '₹72,452', '₹22,452'],
            ['₹1,00,000', '₹1,44,903', '₹44,903'],
            ['₹1,50,000', '₹2,17,355', '₹67,355'],
          ],
        },
      },
      {
        h: 'Interest to report each year on ₹1 lakh',
        p: [
          '₹7,700 in the first year, ₹8,293 in the second, ₹8,931 in the third, ₹9,619 in the fourth and ₹10,360 in the fifth. If you report nothing until the end, the whole ₹44,903 falls into one year and can push part of your income into a higher slab.',
        ],
      },
    ],
  },
  'post-office-mis-calculator': {
    title: 'Post Office MIS Calculator: Monthly Income Scheme',
    steps: [
      'Choose Single or Joint as the Account type.',
      'Enter the Deposit in multiples of ₹1,000.',
      'Check the Interest rate for the quarter in which you open the account and set the Opening date.',
      'Read the Monthly income and the Early closure table.',
    ],
    faq: [
      { q: 'Does the interest rate change after I open an MIS account?', a: 'No. The rate on the opening date stays fixed for the full five years. Later revisions apply only to new accounts.' },
      { q: 'Can I open more than one MIS account?', a: 'Yes, as long as the total stays within your limit of ₹9 lakh. Your share of a joint account counts too, taken as an equal part of the deposit.' },
    ],
    more: [
      {
        h: 'Post office MIS interest per month',
        p: [
          'At 7.4% each lakh brings in ₹617 a month. The payout does not grow, because interest is paid out and nothing is added to the deposit.',
        ],
        table: {
          head: ['Deposit', 'Monthly income', 'In 5 years'],
          rows: [
            ['₹1,00,000', '₹617', '₹37,020'],
            ['₹2,00,000', '₹1,233', '₹73,980'],
            ['₹3,00,000', '₹1,850', '₹1,11,000'],
            ['₹5,00,000', '₹3,083', '₹1,84,980'],
            ['₹9,00,000', '₹5,550', '₹3,33,000'],
            ['₹15,00,000 (joint)', '₹9,250', '₹5,55,000'],
          ],
        },
      },
      {
        h: 'Making the monthly payment earn too',
        p: [
          'Interest left in the post office savings account earns only the savings rate. Some account holders send the payout to a five-year recurring deposit at the same post office. ₹3,083 a month from a ₹5 lakh deposit is ₹1,84,980 over the term before any recurring deposit interest.',
        ],
      },
    ],
  },
  'scss-calculator': {
    title: 'SCSS Calculator: Senior Citizen Savings Scheme',
    steps: [
      'Enter the Deposit, up to ₹30,00,000 in multiples of ₹1,000.',
      'Check the Interest rate and choose the Opening date.',
      'Adjust the TDS threshold for seniors if the rule changes.',
      'Read Income every quarter, TDS at 10% and the Early closure table.',
    ],
    faq: [
      { q: 'How much can I invest in SCSS?', a: 'Up to ₹30 lakh across all your SCSS accounts, in multiples of ₹1,000. Spouses who both qualify can each open an account with their own limit.' },
      { q: 'Who can open an SCSS account?', a: 'Anyone aged 60 or more. People who took retirement can join from 55, and retired defence personnel from 50, if they invest within the time the rules allow after getting their retirement benefits.' },
    ],
    more: [
      {
        h: 'SCSS interest every quarter',
        p: [
          'At 8.2% a year the payout is 2.05% of the deposit each quarter. The first one is smaller, since it covers only the days from opening to the end of that quarter.',
          'TDS starts when the interest for the year passes ₹1 lakh, which happens above a deposit of about ₹12.2 lakh. A yearly declaration that no tax is due can stop it.',
        ],
        table: {
          head: ['Deposit', 'Every quarter', 'Per year', 'In 5 years'],
          rows: [
            ['₹1,00,000', '₹2,050', '₹8,200', '₹41,000'],
            ['₹5,00,000', '₹10,250', '₹41,000', '₹2,05,000'],
            ['₹10,00,000', '₹20,500', '₹82,000', '₹4,10,000'],
            ['₹15,00,000', '₹30,750', '₹1,23,000', '₹6,15,000'],
            ['₹30,00,000', '₹61,500', '₹2,46,000', '₹12,30,000'],
          ],
        },
      },
    ],
  },
  'sip-vs-fd-calculator': {
    steps: [
      'Enter the Monthly investment and slide the Period.',
      'Type the Expected SIP return and the Bank deposit rate.',
      'Choose Your income tax slab and check the LTCG tax and exemption.',
      'Compare SIP after tax with Deposit after tax, and both in today’s money.',
    ],
    faq: [
      { q: 'Why does the deposit rate drop after tax?', a: 'Deposit interest is added to your income every year. In the 30% slab with cess, a 7% deposit gives about 4.8% after tax, which can be lower than inflation.' },
      { q: 'Can a SIP give less than a bank deposit?', a: 'Yes. Equity funds can fall for months or years, and nobody guarantees the return. Bank deposits are insured up to a fixed limit per depositor in each bank, while a mutual fund has no such cover.' },
    ],
    more: [
      {
        h: 'SIP and deposit after tax at modest returns',
        p: [
          'The result depends mostly on the SIP return you type. This table uses a cautious 8% for the SIP and 6.75% for the deposit, with ₹10,000 a month in the 20% slab.',
          'Over three years the gap is only ₹16,931, less than a single bad month in the stock market can take away. The difference becomes meaningful with time.',
        ],
        table: {
          head: ['Years', 'Invested', 'SIP after tax', 'Deposit after tax'],
          rows: [
            ['3', '₹3,60,000', '₹4,08,058', '₹3,91,127'],
            ['5', '₹6,00,000', '₹7,37,760', '₹6,88,725'],
            ['10', '₹12,00,000', '₹17,74,491', '₹15,86,906'],
            ['15', '₹18,00,000', '₹32,80,853', '₹27,58,244'],
            ['20', '₹24,00,000', '₹54,86,891', '₹42,85,810'],
          ],
        },
      },
    ],
  },
  'sip-vs-lumpsum-calculator': {
    steps: [
      'Enter the Monthly SIP and slide the Period.',
      'Type the expected return for the SIP and for the lumpsum.',
      'Leave Invest the same total as a lumpsum ticked, or untick it and enter your own Lumpsum amount.',
      'Read which one ends ahead and the Lumpsum that matches the SIP.',
    ],
    faq: [
      { q: 'Is SIP better than lumpsum?', a: 'With steady growth a lumpsum earns more because all the money is invested for longer. A SIP suits people who invest from a monthly salary, and it lowers the risk of putting everything in just before a fall.' },
      { q: 'When does a SIP come out ahead of a lumpsum?', a: 'When prices fall after the start and recover later. The monthly instalments then buy more units at lower prices, while the lumpsum bought everything at the higher one. This calculator assumes steady growth, so it cannot show that case.' },
    ],
    more: [
      {
        h: '₹10,000 a month or all at once',
        p: [
          'Both columns use a steady 12% a year. The comparison is a little unfair to the SIP: on average its money is invested for only half the time, and few people have the full total ready on day one.',
          'The last column answers a more useful question: the amount that would have to be invested today to reach the same value.',
        ],
        table: {
          head: ['Years', 'SIP value', 'Same total as lumpsum', 'Lumpsum that matches'],
          rows: [
            ['5', '₹8,24,864', '₹10,57,405', '₹4,68,050'],
            ['10', '₹23,23,391', '₹37,27,018', '₹7,48,070'],
            ['15', '₹50,45,760', '₹98,52,418', '₹9,21,841'],
            ['20', '₹99,91,479', '₹2,31,51,103', '₹10,35,784'],
          ],
        },
      },
    ],
  },
  'advance-tax-calculator': {
    title: 'Advance Tax Calculator with Due Dates',
    steps: [
      'Choose Taxable income or Tax amount under Start from.',
      'Fill in the income with regime and age, or the estimated tax with cess.',
      'Enter TDS and TCS expected, and tick Presumptive taxation if it applies to you.',
      'Type what you have paid in the four Paid fields, with 0 for a missed instalment, to see the interest.',
    ],
    faq: [
      { q: 'Who has to pay advance tax?', a: 'Anyone whose tax for the year is ₹10,000 or more after TDS. Resident senior citizens without business or professional income do not have to pay it.' },
      { q: 'Do salaried people pay advance tax?', a: 'Usually the employer’s TDS covers it. It can become due when you also have rent, capital gains or interest and the tax left after TDS is ₹10,000 or more. You can also ask your employer to deduct extra TDS for that income.' },
    ],
    more: [
      {
        h: 'Advance tax due dates and percentages',
        p: [
          'The percentages count from the start of the year. For a tax bill of ₹1,00,000 after TDS the four payments are:',
        ],
        table: {
          head: ['Due by', 'Total due by then', 'This instalment'],
          rows: [
            ['15 June', '15%', '₹15,000'],
            ['15 September', '45%', '₹30,000'],
            ['15 December', '75%', '₹30,000'],
            ['15 March', '100%', '₹25,000'],
          ],
        },
      },
      {
        h: 'Cost of missing the June instalment',
        p: [
          'Income of ₹18 lakh in the new regime with ₹20,000 TDS leaves ₹1,46,400 of advance tax. Skip the ₹21,960 due in June, pay the rest on time, and interest is ₹657 for each of the first three periods and ₹219 for the last, ₹2,190 in all. Paying it a month late still counts as a full quarter for that instalment.',
        ],
      },
    ],
  },
  'capital-gains-tax-india': {
    steps: [
      'Choose what you sold, for example Listed shares or equity mutual funds.',
      'Enter the Purchase date, Sale date, Purchase cost and Sale value.',
      'Add Selling expenses, improvement cost or the 31 January 2018 value when the field appears.',
      'Pick Your income tax slab and read Estimated tax with the rule used in the note.',
    ],
    faq: [
      { q: 'What are the capital gains tax rates on shares now?', a: 'For sales from 23 July 2024, listed shares and equity funds are taxed at 20% if held for up to 12 months, and 12.5% on long-term gains above ₹1.25 lakh a year. Cess of 4% is added.' },
      { q: 'Do I pay tax if I buy another house?', a: 'Reinvesting the long-term gain from a house in another home in India can reduce or remove the tax within set time limits and caps. Enter the amount under Exemption claimed, and confirm the conditions with a tax adviser before you rely on it.' },
    ],
    more: [
      {
        h: 'Holding period and tax rate by asset',
        p: [
          'For sales on or after 23 July 2024, before 4% cess:',
        ],
        table: {
          head: ['Asset', 'Long term after', 'Short-term tax', 'Long-term tax'],
          rows: [
            ['Listed shares, equity funds', '12 months', '20%', '12.5% above ₹1.25 lakh'],
            ['Land or building', '24 months', 'Slab rate', '12.5%, or 20% indexed if older'],
            ['Gold', '24 months', 'Slab rate', '12.5%'],
            ['Debt funds bought from April 2023', 'Never', 'Slab rate', 'Does not apply'],
          ],
        },
      },
      {
        h: 'House sold for ₹70 lakh: which option wins',
        p: [
          'A flat bought in June 2010 for ₹20 lakh and sold in February 2026 is taxed ₹6,50,000 at 12.5% and ₹5,19,377 at 20% with indexation, cess included, so indexation wins. If it had cost ₹10 lakh, the figures would be ₹7,80,000 and ₹9,87,689, and the plain 12.5% is better. The faster the price has risen, the less indexation helps.',
        ],
      },
    ],
  },
  'leave-encashment-calculator': {
    steps: [
      'Choose the Employer type and When is it paid.',
      'Enter Average monthly basic + DA and Completed years of service.',
      'Fill in Leave credited per year and Leave taken or already encashed.',
      'Type the Amount received if you have the payslip, then read the Exemption working table.',
    ],
    faq: [
      { q: 'Is leave encashment on resignation tax-free?', a: 'Leave encashed on resignation gets the same exemption as retirement, within the ₹25 lakh lifetime limit for non-government employees. Leave encashed while you are still working is fully taxable.' },
      { q: 'What if my company gives 45 days of leave a year?', a: 'You are paid for all of it, but the tax exemption counts at most 30 days for each completed year. With 20 years, 45 days a year and 350 days used, 550 days are paid and only 250 count for the exemption.' },
    ],
    more: [
      {
        h: 'Leave encashment formula and tax-free part',
        p: [
          'One day is the monthly basic plus DA divided by 30. At ₹60,000 a month that is ₹2,000, so 350 unused days pay ₹7,00,000. After 25 years in a private company the four tests look like this.',
          'The lowest figure is ₹6,00,000, so ₹1,00,000 is added to salary income. The ten-month test catches people with a large leave balance.',
        ],
        table: {
          head: ['Test', 'Amount'],
          rows: [
            ['Amount received', '₹7,00,000'],
            ['Lifetime limit', '₹25,00,000'],
            ['10 months of average salary', '₹6,00,000'],
            ['Unused leave at 30 days a year', '₹7,00,000'],
          ],
        },
      },
    ],
  },
  'salary-hike-calculator': {
    steps: [
      'Choose Per year or Per month and type your Current salary.',
      'Under I know the, pick Hike %, New salary or Hike amount and fill it in.',
      'Set Inflation to see the raise in buying power.',
      'Add Months of arrears if the new salary starts late.',
    ],
    faq: [
      { q: 'How do I calculate my hike percentage?', a: 'Subtract the current salary from the new one, divide by the current salary and multiply by 100. Going from ₹8 lakh to ₹10 lakh is a 25% hike.' },
      { q: 'Why did my take-home pay rise less than my hike?', a: 'The hike is on gross pay or CTC. Tax rises with income, PF grows with basic pay, and part of the increase may be variable pay or gratuity that does not reach your bank account each month.' },
    ],
    more: [
      {
        h: 'New monthly salary after a hike',
        p: [
          'Yearly CTC on the left, new gross pay per month on the right.',
        ],
        table: {
          head: ['Current CTC', '8% hike', '10% hike', '15% hike', '20% hike'],
          rows: [
            ['₹3 lakh', '₹27,000', '₹27,500', '₹28,750', '₹30,000'],
            ['₹5 lakh', '₹45,000', '₹45,833', '₹47,917', '₹50,000'],
            ['₹8 lakh', '₹72,000', '₹73,333', '₹76,667', '₹80,000'],
            ['₹10 lakh', '₹90,000', '₹91,667', '₹95,833', '₹1,00,000'],
            ['₹15 lakh', '₹1,35,000', '₹1,37,500', '₹1,43,750', '₹1,50,000'],
          ],
        },
      },
      {
        h: 'What is left of a hike after inflation',
        p: [
          'With prices rising 5% a year, a 5% hike keeps your buying power where it was. An 8% hike is really 2.86%, a 10% hike 4.76% and a 12% hike 6.67%. A 3% hike leaves you 1.9% worse off. The exact figure is a division, so it is slightly lower than hike minus inflation.',
        ],
      },
    ],
  },
  'stamp-duty-calculator': {
    steps: [
      'Choose the State and who the Buyer is: Man, Woman or Joint.',
      'Enter the Agreement value and the Government guideline value.',
      'Use the override fields if your registration office quotes other rates.',
      'Read Stamp duty and registration, and compare states in the table.',
    ],
    faq: [
      { q: 'Is stamp duty based on the price I pay?', a: 'It is charged on the higher of the agreement value and the government guideline value, also called circle rate, ready reckoner rate or guidance value.' },
      { q: 'Can a home loan cover stamp duty?', a: 'Generally not. Lenders work out the loan on the property value and expect you to pay duty and registration from your own savings, so plan for it on top of the down payment.' },
    ],
    more: [
      {
        h: 'Duty on a ₹60 lakh flat in ten states',
        p: [
          'Duty plus registration for a man buying in his own name, from the indicative rates built into this page. Cess and city surcharges can add to it.',
        ],
        table: {
          head: ['State', 'Duty rate', 'Duty and registration'],
          rows: [
            ['Delhi', '6%', '₹4,20,000'],
            ['Gujarat', '4.9%', '₹3,54,000'],
            ['Karnataka', '5%', '₹4,20,000'],
            ['Kerala', '8%', '₹6,00,000'],
            ['Maharashtra', '6%', '₹3,90,000'],
            ['Tamil Nadu', '7%', '₹6,60,000'],
            ['Telangana', '7%', '₹4,50,000'],
            ['Uttar Pradesh', '7%', '₹4,80,000'],
            ['Rajasthan', '6%', '₹4,20,000'],
            ['West Bengal', '6%', '₹4,20,000'],
          ],
        },
      },
      {
        h: 'When the guideline value is higher',
        p: [
          'If the ₹60 lakh Maharashtra flat has a ready reckoner value of ₹70 lakh, duty is worked out on ₹70 lakh. It rises from ₹3,60,000 to ₹4,20,000 although you pay the seller the same price. A woman buying alone pays ₹3,00,000 on the original value, since her rate is 1% lower.',
        ],
      },
    ],
  },
  'tds-calculator': {
    title: 'TDS Calculator with Rates and Thresholds',
    steps: [
      'Choose the Type of payment, for example 194J Professional fees.',
      'Enter This payment, without GST and what you Paid earlier this year to the same person.',
      'Tick TDS was already deducted on earlier payments if that is the case, and untick the PAN box if there is no valid PAN.',
      'Read TDS to deduct and Pay to the payee.',
    ],
    faq: [
      { q: 'Is TDS deducted on the GST amount?', a: 'No, when GST is shown separately on the invoice, TDS is calculated on the value before GST. Enter the amount without GST here.' },
      { q: 'What if the payee does not give a PAN?', a: 'TDS is then deducted at the higher of the normal rate and 20% for most payments. On ₹75,000 of professional fees that is ₹15,000 instead of ₹7,500.' },
    ],
    more: [
      {
        h: 'When the yearly limit is crossed',
        p: [
          'You paid a designer ₹35,000 in May without TDS, because the limit for professional fees is ₹50,000 a year. In August you pay another ₹30,000. The total is now ₹65,000, so 10% applies to all of it: deduct ₹6,500 and pay ₹23,500. Many people deduct only ₹3,000 here and later get a notice.',
        ],
      },
      {
        h: 'TDS on four common payments',
        p: [
          'The examples assume that nothing else was paid to the same person this year.',
        ],
        table: {
          head: ['Payment', 'Rate', 'Limit', 'Example'],
          rows: [
            ['Contractor, individual', '1%', '₹30,000 once or ₹1 lakh a year', '₹500 on ₹50,000'],
            ['Office rent', '10%', '₹50,000 a month', '₹6,000 on ₹60,000'],
            ['Commission', '2%', '₹20,000 a year', '₹800 on ₹40,000'],
            ['Professional fees', '10%', '₹50,000 a year', '₹7,500 on ₹75,000'],
          ],
        },
      },
    ],
  },
  'hindi-lorem-ipsum': {
    steps: [
      'Under Generate, choose Paragraphs, Sentences or Words.',
      'Set How many and, for paragraphs, the Sentences per paragraph.',
      'Tick Wrap paragraphs in <p> tags to get HTML with lang="hi" on each paragraph.',
      'Press Regenerate for other sentences, then copy or download the text.',
    ],
    faq: [
      { q: 'Can I use this text in a published design?', a: 'Yes. The sentences were written for this tool and are free to use, though they are meant as placeholders for your real content.' },
      { q: 'What line height suits Hindi text?', a: 'Most Devanagari fonts need more room than Latin ones, because marks sit above and below the letters. A value of 1.6 to 1.8 is a good start for body text. Then look for marks that touch the line above.' },
    ],
    more: [
      {
        h: 'What to check in a Hindi layout',
        p: [
          'A typical output reads: “कमरे की दीवार पर एक सुंदर चित्र टँगा था। बाज़ार से लौटते समय उसने ताज़े फल ख़रीदे।” These details in the sentences show the usual faults.',
        ],
        table: {
          head: ['Look at', 'In words such as', 'Fault it reveals'],
          rows: [
            ['Marks above the line', 'टँगा, गूँज उठीं', 'Line height too small, tops cut off'],
            ['Matras below', 'पुस्तकालय, फूल', 'Overflow hidden on buttons'],
            ['Nukta', 'ख़ुशबू, ज़ोर', 'Font without the dotted letters'],
            ['Conjuncts', 'अध्यापिका, स्वागत', 'Broken half letters'],
            ['Hyphenated pairs', 'धीरे-धीरे', 'Ugly line breaks'],
          ],
        },
      },
    ],
  },
  'hindi-slug-generator': {
    steps: [
      'Paste your Hindi titles, one per line.',
      'Choose Roman (a-z) or Keep Hindi under Slug letters, and the Separator.',
      'Tick Remove small words to drop का, की, में and है.',
      'Set a Maximum length and your Web address before the slug, then copy the list.',
    ],
    faq: [
      { q: 'Should a Hindi site use Roman or Hindi slugs?', a: 'Both work in search engines. Roman slugs are shorter and stay readable when copied into chats and email, while Hindi slugs show the title in the browser address bar.' },
      { q: 'Should I change the slug of an old page?', a: 'Only if you also set up a redirect from the old address. Without one, links and bookmarks break, and the search engine treats the page as new.' },
    ],
    more: [
      {
        h: 'Hindi title to URL slug examples',
        p: [
          'The first title written in Hindi letters is 39 characters long, but a chat app may show it as 279 characters of % codes. The Roman slug is 44 characters everywhere.',
          'Words from English come out as they sound in Hindi, so बटर becomes batar. Change such words by hand to butter, because that is what people type in a search.',
        ],
        table: {
          head: ['Title', 'Roman slug', 'Without small words'],
          rows: [
            ['दिल्ली में घूमने की 10 सबसे अच्छी जगहें', 'dilli-mein-ghumne-ki-10-sabse-acchhi-jagahen', 'dilli-ghumne-10-sabse-acchhi-jagahen'],
            ['आलू के पराठे कैसे बनाएँ', 'alu-ke-parathe-kaise-banaen', 'alu-parathe-kaise-banaen'],
            ['SEO क्या है? पूरी जानकारी हिंदी में', 'seo-kya-hai-puri-jankari-hindi-mein', 'seo-kya-puri-jankari-hindi'],
          ],
        },
      },
    ],
  },
  'hindi-to-roman': {
    steps: [
      'Paste or type Hindi text on the left.',
      'Choose the Style: Hinglish, IAST or ITRANS.',
      'For Hinglish, tick Show long vowels if you want aa, ee and oo.',
      'Turn Drop the silent "a" off for Sanskrit, then copy the result.',
    ],
    faq: [
      { q: 'Why is a name spelled differently from what I expected?', a: 'Roman spellings of Hindi names are a matter of habit: विवेक can be Vivek or Viveck. The tool uses the most regular spelling, so check names on official papers yourself.' },
      { q: 'Is this a translation into English?', a: 'No. It writes the same Hindi words in English letters, so पानी becomes pani, not water. Use a translator if you need the meaning.' },
      { q: 'Why is योग written Yog and not Yoga?', a: 'Hindi drops the final a when speaking. With IAST or ITRANS and Drop the silent "a" switched off, you get Yoga, the Sanskrit reading.' },
    ],
    more: [
      {
        h: 'Hinglish, IAST and ITRANS side by side',
        p: [
          'Hinglish is for reading aloud and chatting. IAST uses marks above and below letters, as in books on Sanskrit and yoga. ITRANS writes the same sounds with capitals only, so it can be typed on any keyboard.',
        ],
        table: {
          head: ['Hindi', 'Hinglish', 'IAST', 'ITRANS'],
          rows: [
            ['नमस्ते', 'Namaste', 'Namaste', 'namaste'],
            ['प्यार', 'Pyar', 'Pyār', 'pyAr'],
            ['ज्ञान', 'Gyan', 'Jñān', 'j~nAn'],
            ['कृष्ण', 'Krishn', 'Kṛṣṇ', 'kRRiShN'],
            ['विद्यालय', 'Vidyalay', 'Vidyālay', 'vidyAlay'],
            ['राजस्थान', 'Rajasthan', 'Rājasthān', 'rAjasthAn'],
            ['खुशबू', 'Khushbu', 'Khuśbū', 'khushbU'],
            ['लड़का', 'Ladka', 'Laṛkā', 'la.DkA'],
          ],
        },
      },
    ],
  },
  'hindi-word-counter': {
    steps: [
      'Paste your text under Your text, or press Sample.',
      'Read Words, Letters, Sentences, Paragraphs and Reading time.',
      'Use Detailed count for form limits, matras, conjuncts and SMS parts.',
      'Press Common words: hidden to include or leave out words such as का and है in the most used list.',
    ],
    faq: [
      { q: 'Which count should I use for a form with a character limit?', a: 'Most online forms count Unicode characters, so use that row of the detailed table. For essays and exams, use the word count.' },
      { q: 'How is the reading time worked out?', a: 'It divides the words by 200 a minute, a steady pace for silent reading. A speech is slower, so allow about one minute for every 120 to 130 words.' },
    ],
    more: [
      {
        h: 'Letters, characters and bytes in Hindi words',
        p: [
          'A form that allows 100 characters may accept only about 50 written letters, since each matra and halant takes a place. Each of these characters also needs 3 bytes in UTF-8, which matters for database columns measured in bytes.',
          'A Hindi SMS holds 70 characters. Longer ones are cut into parts of 67, so 134 characters cost two messages and 135 cost three.',
        ],
        table: {
          head: ['Word', 'Written letters', 'Unicode characters', 'Bytes'],
          rows: [
            ['राम', '2', '3', '9'],
            ['हिंदी', '2', '5', '15'],
            ['नमस्ते', '3', '6', '18'],
            ['स्कूल', '2', '5', '15'],
            ['विद्यार्थी', '3', '10', '30'],
            ['प्रार्थना', '3', '9', '27'],
          ],
        },
      },
    ],
  },
  'indian-language-detector': {
    steps: [
      'Paste text under Text, or press a sample such as Marathi, Tamil, Urdu or Mixed.',
      'Read the Detected language and its share of the letters.',
      'Look at How it was recognised to see the script or the clue words.',
      'For mixed text, compare the shares in the table.',
    ],
    faq: [
      { q: 'Why does it say "Hindi or Marathi"?', a: 'A few words can be valid in both languages. Paste a full sentence so there are enough clue words, such as है for Hindi or आहे for Marathi.' },
      { q: 'Can it recognise Hindi written in English letters?', a: 'No. Text such as “kaise ho” uses Latin letters, so it is shown as English or Roman-script text. Convert it to Devanagari first with Hindi Typing.' },
    ],
    more: [
      {
        h: 'How to recognise Indian scripts',
        p: [
          'Look for the hanging line on top first. Hindi, Marathi, Nepali, Bengali, Assamese and Punjabi have one. Gujarati looks like Hindi without the line, while Odia and the southern scripts are round.',
        ],
        table: {
          head: ['Language', 'Script', 'Sign to look for'],
          rows: [
            ['Hindi', 'Devanagari', 'है, का, में, ड़'],
            ['Marathi', 'Devanagari', 'आहे, आणि, ळ'],
            ['Nepali', 'Devanagari', 'छ, हुनुहुन्छ'],
            ['Bengali', 'Bengali', 'র with a dot below'],
            ['Assamese', 'Bengali', 'ৰ and ৱ'],
            ['Punjabi', 'Gurmukhi', 'ੱ and ੰ above letters'],
            ['Urdu', 'Perso-Arabic', 'ٹ ڈ ڑ ے'],
            ['Sindhi', 'Perso-Arabic', 'ڄ ٻ ڏ ڳ'],
            ['Santali', 'Ol Chiki', 'ᱚ, ᱟ'],
          ],
        },
      },
    ],
  },
  'indian-number-formatter': {
    faq: [
      { q: 'How do I stop it from changing years like 2026?', a: 'Raise "Skip numbers shorter than" to 5. Four-digit years then stay as they are, while 10000 and above get commas.' },
      { q: 'How do I get lakh commas in Excel?', a: 'Set the region of your computer to English (India), or use a custom number format with conditions for one lakh and one crore. Pasting the output from here also works for a column that needs no further sums.' },
    ],
    more: [
      {
        h: 'Lakh and crore commas compared with million',
        p: [
          'The digits never change, only the places of the commas. A comma in the wrong place is the usual reason an Indian amount is misread abroad.',
        ],
        table: {
          head: ['Number', 'Indian', 'International', 'In words'],
          rows: [
            ['10000', '10,000', '10,000', 'Ten thousand'],
            ['100000', '1,00,000', '100,000', 'One lakh'],
            ['1000000', '10,00,000', '1,000,000', 'Ten lakh, one million'],
            ['10000000', '1,00,00,000', '10,000,000', 'One crore, ten million'],
            ['100000000', '10,00,00,000', '100,000,000', 'Ten crore'],
            ['1234567890', '1,23,45,67,890', '1,234,567,890', 'About 123 crore, 1.23 billion'],
          ],
        },
      },
      {
        h: 'Before and after',
        p: [
          '“Rent 35000 and deposit 250000, paid on 15/08/2026. Flat B-1204” becomes “Rent 35,000 and deposit 2,50,000, paid on 15/08/2026. Flat B-1204”. The date and the flat number stay untouched. PIN codes are plain six-digit numbers, so they do get a comma. Take them out before you paste.',
        ],
      },
    ],
  },
  'urdu-numerals-converter': {
    steps: [
      'Paste text that contains digits.',
      'Under Convert all digits to, choose Urdu / Persian, Arabic, Western or Hindi.',
      'Tick Use Arabic-script separators if commas and points should change as well.',
      'Copy the text, or press Use output as input to convert it back.',
    ],
    faq: [
      { q: 'What is the difference between Urdu and Arabic digits?', a: 'Urdu uses the extended set ۰ to ۹ (U+06F0 to U+06F9), shared with Persian. Arabic uses ٠ to ٩ (U+0660 to U+0669). The chart below the converter shows both.' },
      { q: 'How do I write Urdu digits as normal numbers for Excel?', a: 'Paste them here and choose Western 123. Spreadsheets treat Urdu digits as text, so sums work only after this step.' },
    ],
    more: [
      {
        h: 'Dates and amounts in Urdu digits',
        p: [
          'Urdu words run from right to left, but the digits of a number are read from left to right, exactly as in English. So ۱۹۴۷ is typed in the order 1, 9, 4, 7. If a date looks reversed in an app, the fault lies with the display direction, not with the digits.',
        ],
        table: {
          head: ['Western', 'Urdu', 'Arabic', 'Hindi'],
          rows: [
            ['1947', '۱۹۴۷', '١٩٤٧', '१९४७'],
            ['4567', '۴۵۶۷', '٤٥٦٧', '४५६७'],
            ['786', '۷۸۶', '٧٨٦', '७८६'],
            ['15/08/1947', '۱۵/۰۸/۱۹۴۷', '١٥/٠٨/١٩٤٧', '१५/०८/१९४७'],
            ['1,25,000.50', '۱,۲۵,۰۰۰.۵۰', '١,٢٥,٠٠٠.٥٠', '१,२५,०००.५०'],
          ],
        },
      },
    ],
  },
  'bengali-typing': {
    faq: [
      { q: 'Why do two consonants join when I do not want them to?', a: 'Consonants typed next to each other form a conjunct. Put o between them for the inherent vowel, or an underscore: "am_ra" gives আমরা.' },
      { q: 'How do I get a full stop as । in Bengali?', a: 'Type a normal full stop. The option Full stop "." becomes "।" is on for Bengali. A point between digits, as in 2.5, stays a point.' },
      { q: 'How do I type ৎ?', a: 'Type t^ at the end of the word. For example, "bidyut^" gives বিদ্যুৎ.' },
    ],
    more: [
      {
        h: 'Bengali words to type',
        p: [
          'Everyday words such as bari or bhalo need no special spelling, because a built-in list knows them. For other words, type every sound. Capitals give the hard letters: T is ট, D is ড, N is ণ and Sh is ষ.',
        ],
        table: {
          head: ['Type', 'You get', 'Meaning'],
          rows: [
            ['ghor', 'ঘর', 'room, home'],
            ['jol', 'জল', 'water'],
            ['boi', 'বই', 'book'],
            ['phul', 'ফুল', 'flower'],
            ['machh', 'মাছ', 'fish'],
            ['bondhu', 'বন্ধু', 'friend'],
            ['golpo', 'গল্প', 'story'],
            ['bhaShaa', 'ভাষা', 'language'],
            ['shikkha', 'শিক্ষা', 'education'],
            ['brriShTi', 'বৃষ্টি', 'rain'],
            ['bidyut^', 'বিদ্যুৎ', 'electricity'],
          ],
        },
      },
    ],
  },
  'gujarati-typing': {
    faq: [
      { q: 'How do I add the dot (anusvara) in words like હું?', a: 'Type a capital M after the vowel: "huM" gives હું. In the middle of a word an n before another consonant turns into the dot by itself.' },
      { q: 'How do I type ળ and ણ in Gujarati?', a: 'Use capitals: L for ળ and N for ણ, as in "shaaLaa" and "paaNii". Small l and n give લ and ન.' },
    ],
    more: [
      {
        h: 'English letters for Gujarati words',
        p: [
          'Join two consonants only when they are said together. “raajkoT” would become રાજ્કોટ, so type the hidden a as well: “raajakoT” gives રાજકોટ. The same goes for chopaDii and roTalii. Double the vowel, or use a capital, when it is long.',
        ],
        table: {
          head: ['Type', 'You get', 'Meaning'],
          rows: [
            ['ghar', 'ઘર', 'house'],
            ['paaNii', 'પાણી', 'water'],
            ['duudh', 'દૂધ', 'milk'],
            ['roTalii', 'રોટલી', 'flatbread'],
            ['chopaDii', 'ચોપડી', 'book'],
            ['shaaLaa', 'શાળા', 'school'],
            ['savaar', 'સવાર', 'morning'],
            ['raat', 'રાત', 'night'],
            ['mitra', 'મિત્ર', 'friend'],
            ['gnyaan', 'જ્ઞાન', 'knowledge'],
            ['vaDodaraa', 'વડોદરા', 'Vadodara'],
          ],
        },
      },
    ],
  },
  'kannada-typing': {
    faq: [
      { q: 'How do I type ಳ and ಣ?', a: 'Use the capitals L and N. For example, "maLe" gives ಮಳೆ and "haNa" gives ಹಣ.' },
      { q: 'How do I type long ಏ and ಓ?', a: 'Use a capital E for ಏ and a capital O for ಓ, or write ae and oa. "snEha" gives the long vowel, "sneha" the short one.' },
    ],
    more: [
      {
        h: 'Kannada words in English letters',
        p: [
          'Kannada has a short and a long e and o. Small e and o are the short ones, so a word such as ಕಾವೇರಿ needs a capital: “kAvEri”. A single a at the end is the short vowel already built into the letter, as in “mara”.',
        ],
        table: {
          head: ['Type', 'You get', 'Meaning'],
          rows: [
            ['mane', 'ಮನೆ', 'house'],
            ['niiru', 'ನೀರು', 'water'],
            ['UTa', 'ಊಟ', 'meal'],
            ['haalu', 'ಹಾಲು', 'milk'],
            ['huuvu', 'ಹೂವು', 'flower'],
            ['shaale', 'ಶಾಲೆ', 'school'],
            ['makkaLu', 'ಮಕ್ಕಳು', 'children'],
            ['taayi', 'ತಾಯಿ', 'mother'],
            ['tande', 'ತಂದೆ', 'father'],
            ['snEhita', 'ಸ್ನೇಹಿತ', 'friend'],
            ['prIti', 'ಪ್ರೀತಿ', 'love'],
          ],
        },
      },
    ],
  },
  'malayalam-typing': {
    faq: [
      { q: 'How do I type റ്റ and ട്ട?', a: 'Small "tt" gives റ്റ, as in കാറ്റ്. Capital "TT" gives ട്ട, as in "paaTT" for പാട്ട്.' },
      { q: 'Why do I get പുസ്ടകം when I type pustakam?', a: 'A single t stands for ട in this scheme. For ത type th: "pusthakam" gives പുസ്തകം.' },
    ],
    more: [
      {
        h: 'Manglish spellings that give the right word',
        p: [
          'Write what you hear, with capitals for the heavy letters T, D, N, L and R. A few sounds need care: th is ത, a single t is ട and nk gives ങ്ക.',
        ],
        table: {
          head: ['Type', 'You get', 'Meaning'],
          rows: [
            ['viiT', 'വീട്', 'house'],
            ['veLLam', 'വെള്ളം', 'water'],
            ['chOR', 'ചോറ്', 'cooked rice'],
            ['paal', 'പാൽ', 'milk'],
            ['chaaya', 'ചായ', 'tea'],
            ['kuTTi', 'കുട്ടി', 'child'],
            ['pusthakam', 'പുസ്തകം', 'book'],
            ['puuv', 'പൂവ്', 'flower'],
            ['puzha', 'പുഴ', 'river'],
            ['thEnga', 'തേങ്ങ', 'coconut'],
            ['snEham', 'സ്നേഹം', 'love'],
          ],
        },
      },
    ],
  },
  'marathi-typing': {
    faq: [
      { q: 'How do I type ळ and ण in Marathi?', a: 'Use a capital L for ळ and a capital N for ण. For example, "shaaLaa" gives शाळा and "paaNii" gives पाणी.' },
      { q: 'Can I keep an English word inside Marathi text?', a: 'Yes. Put it in curly braces, for example {Google}. The braces disappear and the word stays in English letters.' },
    ],
    more: [
      {
        h: 'Marathi words and how to type them',
        p: [
          'The hidden “a” in the middle of a word must be typed. “mulgaa” joins the letters and gives मुल्गा, while “mulagaa” gives मुलगा. At the end of a word it can be left out, so “ghar” is enough for घर.',
        ],
        table: {
          head: ['Type', 'You get', 'Meaning'],
          rows: [
            ['aai', 'आई', 'mother'],
            ['ghar', 'घर', 'house'],
            ['mulagaa', 'मुलगा', 'boy'],
            ['mulagii', 'मुलगी', 'girl'],
            ['jevaN', 'जेवण', 'meal'],
            ['sakaaL', 'सकाळ', 'morning'],
            ['pustak', 'पुस्तक', 'book'],
            ['maitriiN', 'मैत्रीण', 'female friend'],
            ['shikShaN', 'शिक्षण', 'education'],
            ['divaaLii', 'दिवाळी', 'Diwali'],
            ['DOkTar', 'डॉक्टर', 'doctor'],
          ],
        },
      },
    ],
  },
  'nepali-typing': {
    faq: [
      { q: 'Is the output Preeti or Unicode?', a: 'It is Unicode. You can paste it anywhere, but it will not display correctly in a document that uses the older Preeti font.' },
      { q: 'Can I turn this text into Preeti for an old document?', a: 'Not here. Preeti is a font that draws Nepali shapes over English letters, so it needs a Unicode to Preeti converter. New documents, forms and websites should use Unicode.' },
    ],
    more: [
      {
        h: 'Romanised Nepali word list',
        p: [
          'Smart word endings makes a final i long and turns a final a into आ, which is right for most casual spellings. For a word that ends in a plain consonant, leave the a away: “bidyaalay” gives बिद्यालय, “bidyaalaya” would give बिद्यालया.',
        ],
        table: {
          head: ['Type', 'You get', 'Meaning'],
          rows: [
            ['aamaa', 'आमा', 'mother'],
            ['ghar', 'घर', 'house'],
            ['paanii', 'पानी', 'water'],
            ['khaanaa', 'खाना', 'food'],
            ['chiyaa', 'चिया', 'tea'],
            ['saathii', 'साथी', 'friend'],
            ['bihaan', 'बिहान', 'morning'],
            ['paisaa', 'पैसा', 'money'],
            ['pustak', 'पुस्तक', 'book'],
            ['pokharaa', 'पोखरा', 'Pokhara'],
            ['kaaThamaaDauM', 'काठमाडौं', 'Kathmandu'],
          ],
        },
      },
    ],
  },
  'odia-typing': {
    faq: [
      { q: 'How do I type ଡ଼ and ଳ?', a: 'Use a capital R for ଡ଼ and a capital L for ଳ. For example, "phaLa" gives ଫଳ.' },
      { q: 'How do I type Odia numbers such as ୧୨୩?', a: 'Tick Odia digits in the options. Every number you type from then on appears in Odia digits, and unticking it brings back 123.' },
    ],
    more: [
      {
        h: 'Odia words in English letters',
        p: [
          'The vowel spoken at the end of most Odia words is built into the last letter, so “phula” and “phul” both give ଫୁଲ. Long ଆ needs aa. Write chh for ଛ, since ch gives ଚ.',
        ],
        table: {
          head: ['Type', 'You get', 'Meaning'],
          rows: [
            ['ghara', 'ଘର', 'house'],
            ['paaNi', 'ପାଣି', 'water'],
            ['bhaata', 'ଭାତ', 'cooked rice'],
            ['phula', 'ଫୁଲ', 'flower'],
            ['gachha', 'ଗଛ', 'tree'],
            ['pilaa', 'ପିଲା', 'child'],
            ['bahi', 'ବହି', 'book'],
            ['sakaaLa', 'ସକାଳ', 'morning'],
            ['raati', 'ରାତି', 'night'],
            ['sundara', 'ସୁନ୍ଦର', 'beautiful'],
            ['oRishaa', 'ଓଡ଼ିଶା', 'Odisha'],
          ],
        },
      },
    ],
  },
  'punjabi-typing': {
    faq: [
      { q: 'How do I type the addak (ੱ)?', a: 'Double the consonant: "pakkaa" gives ਪੱਕਾ and "sachchaa" gives ਸੱਚਾ.' },
      { q: 'Can I get Shahmukhi, the Urdu script for Punjabi?', a: 'No, this page writes Gurmukhi only, the script used in Indian Punjab. Shahmukhi needs a different set of letters and runs from right to left.' },
    ],
    more: [
      {
        h: 'Punjabi words in Gurmukhi',
        p: [
          'Double letters matter in Punjabi. “duddh” with a double d gives ਦੁੱਧ, and leaving one out gives ਦੁਧ. For names of places and people, check the vowel in the middle of the word, since casual spelling often hides whether it is long.',
        ],
        table: {
          head: ['Type', 'You get', 'Meaning'],
          rows: [
            ['ghar', 'ਘਰ', 'house'],
            ['paaNii', 'ਪਾਣੀ', 'water'],
            ['duddh', 'ਦੁੱਧ', 'milk'],
            ['roTii', 'ਰੋਟੀ', 'bread'],
            ['lassii', 'ਲੱਸੀ', 'buttermilk drink'],
            ['piND', 'ਪਿੰਡ', 'village'],
            ['munDaa', 'ਮੁੰਡਾ', 'boy'],
            ['kuRii', 'ਕੁੜੀ', 'girl'],
            ['kitaab', 'ਕਿਤਾਬ', 'book'],
            ['rukkh', 'ਰੁੱਖ', 'tree'],
            ['khushii', 'ਖੁਸ਼ੀ', 'happiness'],
          ],
        },
      },
    ],
  },
  'sanskrit-typing': {
    title: 'Sanskrit Typing Online: ITRANS and IAST',
    faq: [
      { q: 'How do I type ऋ, ज्ञ and ऽ in ITRANS?', a: 'Type RRi for ऋ, j~n (or GY) for ज्ञ, and .a or an apostrophe for the avagraha ऽ. "kRRiShNa" gives कृष्ण.' },
      { q: 'How do I write । and ॥ in a shloka?', a: 'Type | after the first half and || at the end. A full stop also becomes । unless you switch that option off.' },
    ],
    more: [
      {
        h: 'ITRANS, IAST and Devanagari table',
        p: [
          'Choose the scheme under Input scheme before you paste. Reading IAST text as ITRANS gives wrong letters, because the marked letters are unknown there.',
        ],
        table: {
          head: ['ITRANS', 'IAST', 'Devanagari'],
          rows: [
            ['namaH', 'namaḥ', 'नमः'],
            ['shaantiH', 'śāntiḥ', 'शान्तिः'],
            ['raamaayaNam', 'rāmāyaṇam', 'रामायणम्'],
            ['saMskRRitam', 'saṃskṛtam', 'संस्कृतम्'],
            ['RRiShiH', 'ṛṣiḥ', 'ऋषिः'],
            ['lakShmIH', 'lakṣmīḥ', 'लक्ष्मीः'],
            ['chandraH', 'candraḥ', 'चन्द्रः'],
            ['ga~Ngaa', 'gaṅgā', 'गङ्गा'],
            ['pa~ncha', 'pañca', 'पञ्च'],
            ['so.aham', 'so\'ham', 'सोऽहम्'],
          ],
        },
      },
      {
        h: 'Vowel at the end of a word',
        p: [
          'Unlike Hindi typing, nothing is dropped or added. “yoga” gives योग and “yog” gives योग् with a halant. When a word at the end of a line shows an unwanted halant, add the missing a. When म् should be the dot, type M in place of m, as many printed books do before a consonant.',
        ],
      },
    ],
  },
  'tamil-typing': {
    faq: [
      { q: 'How do I type long ஏ and ஓ?', a: 'A small e or o gives the short vowel. Use E or ae for ஏ, and O or oa for ஓ: "pEsu" gives பேசு.' },
      { q: 'How do I type ஸ, ஜ and ஷ?', a: 'Use a capital S for ஸ, j for ஜ and sh for ஷ. Small s gives ச, the usual letter in native Tamil words.' },
    ],
    more: [
      {
        h: 'Tanglish spellings for common Tamil words',
        p: [
          'Tamil has one letter for t and d sounds and one for th and dh, so “viiDu” and “viitu” look alike. Double a consonant when you hear it strongly: “paLLi” is பள்ளி, while a single L in “paLi” gives பளி.',
        ],
        table: {
          head: ['Type', 'You get', 'Meaning'],
          rows: [
            ['viiDu', 'வீடு', 'house'],
            ['thaNNiir', 'தண்ணீர்', 'water'],
            ['sORu', 'சோறு', 'cooked rice'],
            ['paal', 'பால்', 'milk'],
            ['puu', 'பூ', 'flower'],
            ['maram', 'மரம்', 'tree'],
            ['paLLi', 'பள்ளி', 'school'],
            ['puththagam', 'புத்தகம்', 'book'],
            ['kuzhanthai', 'குழந்தை', 'child'],
            ['mazhai', 'மழை', 'rain'],
            ['anbu', 'அன்பு', 'love'],
          ],
        },
      },
    ],
  },
  'telugu-typing': {
    faq: [
      { q: 'How do I get ట instead of త?', a: 'Use a capital T for ట and a small t for త: "paaTa" gives పాట. The same goes for D డ and d ద.' },
      { q: 'Can I type Telugu directly without the English text beside it?', a: 'Yes. Open the tab Type directly. Each word changes to Telugu when you press space, and Ctrl+G switches between Telugu and English.' },
    ],
    more: [
      {
        h: 'Telugu words and their spelling in English',
        p: [
          'Small e and o are short. Many common words have the long vowel, so “rOju” gives రోజు and “prEma” gives ప్రేమ. Double the consonant where you hear it held, as in cheTTu.',
        ],
        table: {
          head: ['Type', 'You get', 'Meaning'],
          rows: [
            ['illu', 'ఇల్లు', 'house'],
            ['niiLLu', 'నీళ్ళు', 'water'],
            ['paalu', 'పాలు', 'milk'],
            ['annam', 'అన్నం', 'cooked rice'],
            ['cheTTu', 'చెట్టు', 'tree'],
            ['puulu', 'పూలు', 'flowers'],
            ['baDi', 'బడి', 'school'],
            ['pillalu', 'పిల్లలు', 'children'],
            ['snEhituDu', 'స్నేహితుడు', 'friend'],
            ['rOju', 'రోజు', 'day'],
            ['chEpa', 'చేప', 'fish'],
          ],
        },
      },
    ],
  },
  'hindi-alphabet-chart': {
    faq: [
      { q: 'I cannot hear anything. What should I do?', a: 'The sound comes from the Hindi voice on your device. Install Hindi under text-to-speech in your phone or computer settings, then reload the page.' },
      { q: 'How many letters are there in the Hindi alphabet?', a: 'Schools usually teach 11 vowels, or 13 with अं and अः, and 33 basic consonants. Adding the conjuncts क्ष, त्र, ज्ञ, श्र and the letters ड़ and ढ़ brings the total to 52.' },
      { q: 'Can I print the chart?', a: 'Yes. Press Save chart on any tab to download it as a picture and print that. The barakhadi tab saves the chart of the consonant you have chosen.' },
    ],
    more: [
      {
        h: 'Hindi consonants by varg',
        p: [
          'The first 25 consonants stand in five groups of five, named after their first letter. In each row the second and fourth letters are said with a puff of breath, and the fifth comes through the nose. Learning them row by row is easier than learning 33 separate shapes.',
        ],
        table: {
          head: ['Group', 'Letters', 'Where the sound is made'],
          rows: [
            ['क वर्ग', 'क ख ग घ ङ', 'Throat'],
            ['च वर्ग', 'च छ ज झ ञ', 'Middle of the palate'],
            ['ट वर्ग', 'ट ठ ड ढ ण', 'Tongue curled back'],
            ['त वर्ग', 'त थ द ध न', 'Tongue at the teeth'],
            ['प वर्ग', 'प फ ब भ म', 'Lips'],
            ['अन्तःस्थ', 'य र ल व', 'Between vowel and consonant'],
            ['ऊष्म', 'श ष स ह', 'Breath through a narrow gap'],
          ],
        },
      },
    ],
  },
  'hindi-keyboard': {
    faq: [
      { q: 'How do I type a half letter?', a: 'Type the letter, then the halant (D key), then the next letter. For example क, halant, य gives क्य.' },
      { q: 'How do I type क्ष, त्र, ज्ञ and श्र?', a: 'Hold Shift and press 7 for क्ष, 6 for त्र, 5 for ज्ञ and 8 for श्र.' },
      { q: 'Is InScript the same as Remington?', a: 'No. Remington (Gail) follows the old Hindi typewriter and puts the letters on different keys. Read the exam notice to see which layout is allowed before you practise.' },
    ],
    more: [
      {
        h: 'InScript key positions to learn first',
        p: [
          'Vowel signs lie on the left. The home row has ो A, े S, ् D, ि F and ु G. With Shift the same keys give the full vowels ओ, ए, अ, इ and उ. On the consonant side Shift usually adds the breath, so you learn two letters with each key.',
        ],
        table: {
          head: ['Key', 'Normal', 'With Shift'],
          rows: [
            ['K', 'क', 'ख'],
            ['I', 'ग', 'घ'],
            ['; (semicolon)', 'च', 'छ'],
            ['P', 'ज', 'झ'],
            ['L', 'त', 'थ'],
            ['O', 'द', 'ध'],
            ['H', 'प', 'फ'],
            ['Y', 'ब', 'भ'],
            ['M', 'स', 'श'],
            ['C', 'म', 'ण'],
            ['N', 'ल', 'ळ'],
          ],
        },
      },
    ],
  },
  'rupee-symbol-copy': {
    title: 'Rupee Symbol ₹ Copy and Paste, Excel and HTML',
    faq: [
      { q: 'Why does ₹ show as an empty box?', a: 'The font in use is too old to include the sign. Switch to a current font such as Arial, Calibri, Nirmala UI or Noto Sans, or write Rs. instead.' },
      { q: 'How do I get ₹ in Excel cells?', a: 'Press Ctrl+1, choose Currency and pick ₹ from the symbol list. The numbers stay numbers, so sums keep working, which is not the case when you type the sign as text.' },
    ],
    more: [
      {
        h: '₹, Rs. and INR: which one to use',
        p: [
          'Put ₹ directly before the number without a space. A minus sign goes first, as in -₹500. The ending /- says that no paise follow, which stops others from adding digits on a cheque or a paper bill. Leave it out in spreadsheets and invoices made on a computer.',
        ],
        table: {
          head: ['Form', 'Where it fits'],
          rows: [
            ['₹1,25,000', 'Prices, invoices, websites'],
            ['₹1,25,000/-', 'Cheques, receipts by hand'],
            ['Rs. 1,25,000', 'SMS and old printers without the sign'],
            ['INR 1,25,000', 'Bank transfers and foreign customers'],
          ],
        },
      },
      {
        h: '₹ and ₨ are not the same',
        p: [
          '₨ is U+20A8, an older sign for the word rupees that is also used for the currencies of Pakistan, Nepal and Sri Lanka. ₹ belongs to India alone. A screen reader or a search treats the two as different characters, so use ₹ for Indian prices.',
        ],
      },
    ],
  },
  '8d-audio': {
    steps: [
      'Drop your song on the tool.',
      'Tap Classic 8D, Slow drift or Fast spin.',
      'Fine-tune One full circle takes, How far it moves, Room echo and Direction.',
      'Put on headphones, press Play result and download the file as MP3 or WAV.',
    ],
    faq: [
      { q: 'Why do I hear no movement?', a: 'Use headphones and check that mono audio is turned off in your phone’s accessibility settings. A single speaker plays both channels together.' },
      { q: 'Can I upload 8D versions of songs to YouTube?', a: 'The effect does not change who owns the song. Publish it only if you have the rights or the track is free to use, because music services recognise altered copies too.' },
    ],
    more: [
      {
        h: '8D audio settings for a 4-minute song',
        p: [
          'The circle time decides the mood. Slow circles stay in the background, fast ones can make some listeners dizzy. A common trick is to choose a time that matches the music: at 120 beats a minute, 8 seconds is exactly 16 beats, so the sound returns to the front on the beat.',
        ],
        table: {
          head: ['Preset', 'One circle', 'Movement', 'Room echo', 'Circles in 4 minutes'],
          rows: [
            ['Slow drift', '20 s', '75%', '35%', '12'],
            ['Classic 8D', '9 s', '90%', '25%', '26.7'],
            ['Fast spin', '4 s', '100%', '10%', '60'],
          ],
        },
      },
    ],
  },
  'audio-merger-overlay': {
    steps: [
      'Choose your voice or main recording as Track 1 and the music as Track 2.',
      'Set Track 1 volume and Track 2 volume, and Track 2 starts at if the music should come in later.',
      'Tick Lower track 2 while track 1 is loud for speech over music.',
      'Press Play mix, adjust, then download the mix.',
    ],
    faq: [
      { q: 'What is the difference from joining audio?', a: 'This tool layers the tracks so that both are heard together. To play one track after the other, use the Audio Joiner.' },
      { q: 'Can I mix three or more tracks?', a: 'Yes, in steps. Mix two, download the result as WAV so nothing is lost, then load it as Track 1 and add the next track.' },
    ],
    more: [
      {
        h: 'How loud should background music be under a voice',
        p: [
          'Percentages mislead, because hearing does not work in a straight line. Halving the slider lowers the music by about 6 dB, which most people hear as only a bit quieter.',
        ],
        table: {
          head: ['Track 2 volume', 'Change', 'Use it for'],
          rows: [
            ['100%', '0 dB', 'Two equal tracks, such as a duet'],
            ['40%', '-8 dB', 'Music between spoken parts'],
            ['20%', '-14 dB', 'Quiet music under speech'],
            ['10%', '-20 dB', 'A hint of room sound or rain'],
          ],
        },
      },
      {
        h: 'What ducking does here',
        p: [
          'While track 1 is loud, the music drops to 30% of its set level, about 10 dB, and it rises again slowly in the pauses. With ducking on, you can keep the slider higher, around 60%, and the voice still stays clear.',
        ],
      },
    ],
  },
  'audio-silence-generator': {
    steps: [
      'Type the Length as 10, 1:30 or 1:00:00.',
      'Choose the Sample rate and Mono or Stereo.',
      'Check the size shown under Silent file.',
      'Pick MP3 or WAV and press Download silence.',
    ],
    faq: [
      { q: 'Is the file really silent?', a: 'The WAV file contains only zero samples, which is complete digital silence. No noise or tone is added.' },
      { q: 'How long should the gap between songs be?', a: 'Two seconds is the classic gap on CDs. Podcasts often leave half a second to one second between sections, and announcements at a station or an event need three seconds or more.' },
    ],
    more: [
      {
        h: 'Size of a one-minute silent WAV file',
        p: [
          'A WAV stores every sample, even when all of them are zero, so silence takes as much space as music. An MP3 of the same minute at 128 kbps is about 0.9 MB.',
        ],
        table: {
          head: ['Sample rate', 'Typical use', 'Mono', 'Stereo'],
          rows: [
            ['8 kHz', 'Phone systems', '0.92 MB', '1.83 MB'],
            ['16 kHz', 'Speech software', '1.83 MB', '3.66 MB'],
            ['44.1 kHz', 'Music, CD', '5.05 MB', '10.09 MB'],
            ['48 kHz', 'Video editing', '5.49 MB', '10.99 MB'],
          ],
        },
      },
    ],
  },
  'audio-splitter': {
    steps: [
      'Drop one audio file on the tool.',
      'Choose Equal parts, Every N seconds, At silence or At set times.',
      'Fill in the fields that appear, for example 1:20, 3:05, 7:42 under Cut at.',
      'Choose MP3 or WAV and press Split audio. Several parts download as a ZIP.',
    ],
    faq: [
      { q: 'No silence is found in my recording. What can I change?', a: 'Raise the silence level from −42 dB towards −30 dB and shorten the minimum silence. Room noise often sits around −45 to −35 dB.' },
      { q: 'Do the parts lose quality?', a: 'The file is decoded and saved again, so an MP3 loses a little each time. Choose WAV, or 256 or 320 kbps, if you want to edit the parts further.' },
    ],
    more: [
      {
        h: 'Which way of splitting to choose',
        p: [
          'Files are numbered in order, such as lecture-01.mp3 and lecture-02.mp3, and a table lists where each part begins and ends.',
        ],
        table: {
          head: ['You have', 'Choose', 'Enter'],
          rows: [
            ['A 60-minute lecture for WhatsApp', 'Every N seconds', '900, which gives 4 parts'],
            ['One side of a cassette', 'At silence', '-42 dB and 2 s'],
            ['A mix with a known track list', 'At set times', 'The start time of each song'],
            ['A file to share among 5 people', 'Equal parts', '5'],
          ],
        },
      },
      {
        h: 'When quiet songs are cut in the middle',
        p: [
          'A soft passage can fall below the silence level. Raise Silence lasts at least to 1.5 or 2 seconds, so that a short pause between two notes is ignored but the real gap between songs still counts. Keep around each part leaves a little room, so the last note does not end abruptly.',
        ],
      },
    ],
  },
  'bass-booster': {
    steps: [
      'Choose the song you want to boost.',
      'Tap Warm, Club, Car subwoofer or Extreme.',
      'Adjust Bass boost and Boost below, and raise Lower the volume first if the result sounds squashed.',
      'Compare Play original with Play result, then download.',
    ],
    faq: [
      { q: 'Why does a strong boost make the rest sound quieter?', a: 'Loud bass uses up the available headroom, and the limiter then turns the whole track down on every hit. Use less boost or a lower cut-off frequency.' },
      { q: 'Can too much bass damage my speakers?', a: 'Small speakers can distort or fail when they are driven hard with strong bass for a long time. If you hear rattling or crackling, turn the volume down at once and use a lower boost.' },
    ],
    more: [
      {
        h: 'Bass boost in dB and what it means',
        p: [
          'Every 6 dB doubles the strength of the bass signal. Around 9 dB is plenty for most songs, because modern recordings already use nearly all the available level.',
        ],
        table: {
          head: ['Preset', 'Boost', 'Signal strength', 'Works below'],
          rows: [
            ['Warm', '5 dB', '1.8 times', '140 Hz'],
            ['Club', '9 dB', '2.8 times', '110 Hz'],
            ['Car subwoofer', '14 dB', '5 times', '80 Hz'],
            ['Extreme', '20 dB', '10 times', '100 Hz'],
          ],
        },
      },
      {
        h: 'Why phone speakers show no difference',
        p: [
          'A phone speaker can hardly play anything below about 200 Hz, so boosting 60 or 80 Hz changes nothing you can hear. For phones, set Boost below to 250 or 300 Hz and keep the gain under 8 dB. Judge deep bass on headphones or a car system.',
        ],
      },
    ],
  },
  'voice-changer': {
    steps: [
      'Press Record your voice, or drop a recording on the tool.',
      'Tap a preset such as Chipmunk, Deep voice, Robot or Phone call.',
      'Move Pitch, Robot, Echo and Cave reverb to taste.',
      'Press Play result, then download as MP3 or WAV.',
    ],
    faq: [
      { q: 'Does this hide who is speaking?', a: 'Not reliably. A pitch change can often be undone, and people may still recognise word choice and rhythm. Do not depend on it for anonymity.' },
      { q: 'Can I change my voice live during a call?', a: 'No. This page works on a recording of up to 5 minutes from the microphone or on a file. Live calls need a program that acts as a virtual microphone.' },
    ],
    more: [
      {
        h: 'Pitch in semitones for each voice',
        p: [
          'A semitone is one key on a piano, black keys included. Twelve of them make the voice exactly one octave higher or lower. Changes of 2 to 4 semitones still sound like a real person, larger ones sound like a cartoon.',
        ],
        table: {
          head: ['Preset', 'Pitch', 'Voice becomes', 'Extra effect'],
          rows: [
            ['Chipmunk', '+8', '1.59 times higher', 'None'],
            ['Alien', '+5', '1.33 times higher', 'Robot 45%, echo'],
            ['Deep voice', '-5', '0.75 of the pitch', 'None'],
            ['Monster', '-9', '0.59 of the pitch', 'Robot 20%, reverb'],
            ['Robot', '0', 'Same pitch', 'Robot 85%'],
            ['Phone call', '0', 'Same pitch', 'Only 420 to 3,000 Hz kept'],
          ],
        },
      },
    ],
  },
  'video-reverse': {
    steps: [
      'Drop a short video on the tool.',
      'Enter Start and End in seconds, or leave End empty for the whole clip.',
      'Choose the Frame rate, Resolution and what happens to the Sound.',
      'Press Reverse video and keep the tab open until it is ready.',
    ],
    faq: [
      { q: 'How can I reverse a longer video?', a: 'Set a start and end time to reverse it in sections, then join the results with the Video Merger, last section first.' },
      { q: 'Why does my browser run out of memory?', a: 'Large frames fill the memory quickly, above all on phones. Set Resolution to Up to 854 px, use 15 fps and reverse a shorter section.' },
    ],
    more: [
      {
        h: 'Longest clip at each frame rate',
        p: [
          'All frames wait in memory before the first one is written, which is why the limit counts frames and not minutes.',
        ],
        table: {
          head: ['Frame rate', 'Longest clip', 'Looks'],
          rows: [
            ['12 fps', '2 min 30 s', 'Choppy, fine for drawings'],
            ['15 fps', '2 min', 'Slightly choppy'],
            ['24 fps', '1 min 15 s', 'Like a film'],
            ['30 fps', '1 min', 'Smooth, best for sport'],
          ],
        },
      },
      {
        h: 'Clips that look good backwards',
        p: [
          'Pick movement with a clear direction: water splashing, a glass breaking, a jump into a pool, paper being torn or colour powder thrown in the air. People walking look odd rather than funny. Reversed speech cannot be understood, so choose No sound or Normal direction and add music later.',
        ],
      },
    ],
  },
  'gif-compressor': {
    steps: [
      'Drop one or more GIFs on the tool.',
      'Raise Compression and choose fewer Colors.',
      'Lower the Size or remove every 2nd, 3rd or 4th of the Frames if the file is still large.',
      'Press Compress GIF and compare the two previews before you download.',
    ],
    faq: [
      { q: 'What should I try when the GIF is still too big?', a: 'Lower the size to 70% first, because half as many pixels means roughly half the data. Then remove every second frame and use 64 colors.' },
      { q: 'Why did my GIF not get any smaller?', a: 'It was already well compressed. In that case the page keeps the original file and tells you so. Fewer colors, a smaller size or fewer frames will still help.' },
    ],
    more: [
      {
        h: 'What each setting saves',
        p: [
          'Work from the top of the table down and stop when the file fits. Scaling comes first because it saves the most for the least visible loss.',
        ],
        table: {
          head: ['Setting', 'Data left', 'What you notice'],
          rows: [
            ['Size 90%', '81% of the pixels', 'Almost nothing'],
            ['Size 70%', '49% of the pixels', 'Small text gets harder to read'],
            ['Size 50%', '25% of the pixels', 'Clearly smaller picture'],
            ['64 colors', '6 bits a pixel in place of 8', 'Bands in skies and skin'],
            ['16 colors', '4 bits a pixel', 'Good only for drawings'],
            ['Remove every 2nd frame', 'Half the frames', 'Movement looks less smooth'],
          ],
        },
      },
    ],
  },
  'gif-resizer': {
    steps: [
      'Drop your GIFs on the tool.',
      'Choose Width, Height, Percent or Exact size under Resize by.',
      'Type the pixels, for example 320, or move the Scale slider.',
      'Tick Pixel art for sprites and icons, then press Resize GIF.',
    ],
    faq: [
      { q: 'Does enlarging a GIF improve its quality?', a: 'No. It only makes the pixels larger, and the file grows. Enlarge a GIF only when a site asks for a minimum size.' },
      { q: 'Will the animation keep its speed?', a: 'Yes. Only the size of the frames changes. The delay of each frame and the loop setting are copied from the original.' },
    ],
    more: [
      {
        h: 'GIF size after resizing a 640 × 360 original',
        p: [
          'Halving the width leaves a quarter of the pixels, so the file usually drops to somewhere near that share as well. With Exact size the picture is stretched if the shape differs, so work out the second side first: height = new width × old height ÷ old width.',
        ],
        table: {
          head: ['New width', 'Height', 'Pixels left'],
          rows: [
            ['480 px', '270 px', '56%'],
            ['320 px', '180 px', '25%'],
            ['240 px', '135 px', '14%'],
          ],
        },
      },
      {
        h: 'Enlarging pixel art cleanly',
        p: [
          'Use Percent with 200 or 300%. Each pixel then becomes a block of exactly 2 × 2 or 3 × 3, and every edge stays straight. At 150% some pixels would become one wide and others two wide, which makes thin lines look uneven.',
        ],
      },
    ],
  },
  'gif-reverse': {
    steps: [
      'Choose one or more GIFs to play backwards.',
      'Choose Reversed or Boomerang (forward, then back).',
      'Press Reverse GIF.',
      'Compare the result with the original and download it.',
    ],
    faq: [
      { q: 'Why is the boomerang file larger?', a: 'It holds nearly twice as many frames. Run the result through the GIF Compressor to bring the size down.' },
      { q: 'Does reversing reduce the quality?', a: 'Hardly. The frames are drawn again with up to 256 colors each, the most a GIF can hold, so small colour changes are possible but the size stays the same.' },
    ],
    more: [
      {
        h: 'Reversed or boomerang: frames and length',
        p: [
          'A boomerang does not repeat the first and the last frame, since showing them twice would look like a short stop. A GIF with n frames therefore becomes one with 2 × n - 2 frames.',
        ],
        table: {
          head: ['Original', 'Reversed', 'Boomerang'],
          rows: [
            ['10 frames, 1 s', '10 frames, 1 s', '18 frames, 1.8 s'],
            ['20 frames, 2 s', '20 frames, 2 s', '38 frames, 3.8 s'],
            ['50 frames, 5 s', '50 frames, 5 s', '98 frames, 9.8 s'],
          ],
        },
      },
      {
        h: 'When the last frame is held longer',
        p: [
          'Many GIFs pause on the final picture for a second or two. After reversing, that pause sits at the start, so the GIF seems to be stuck before it moves. Set an even delay first with the GIF Speed Changer, then reverse it.',
        ],
      },
    ],
  },
  'gif-speed': {
    steps: [
      'Choose the GIFs that run too fast or too slow.',
      'Choose Speed, Frame delay or Total length under Set.',
      'Move the slider, for example to 2×, or type the milliseconds or seconds.',
      'Choose how often it should Repeat and press Change speed.',
    ],
    faq: [
      { q: 'Why does a very fast GIF lose frames?', a: 'The fastest reliable rate is 50 frames per second. Beyond that, skipping frames is the only way to make the animation finish sooner.' },
      { q: 'How do I make a GIF exactly 3 seconds long?', a: 'Choose Total length and type 3. All frame delays are scaled together, so pauses keep their share of the time.' },
    ],
    more: [
      {
        h: 'GIF frame delay to FPS',
        p: [
          'A GIF stores a pause after each frame rather than a frame rate. Divide 1,000 by the delay to get frames per second.',
          'A GIF with 100 ms per frame can run up to 5 times faster before frames have to go, because 100 ÷ 5 is the 20 ms limit.',
        ],
        table: {
          head: ['Delay', 'Frames per second', 'Typical look'],
          rows: [
            ['20 ms', '50', 'Very smooth, large file'],
            ['30 ms', '33.3', 'Like phone video'],
            ['40 ms', '25', 'Like TV'],
            ['50 ms', '20', 'Good for screen recordings'],
            ['80 ms', '12.5', 'Common for memes'],
            ['100 ms', '10', 'Slightly jerky'],
            ['200 ms', '5', 'Slide by slide'],
          ],
        },
      },
    ],
  },
  'gif-to-video': {
    steps: [
      'Drop an animated GIF on the tool.',
      'Choose the Video format: MP4 or WebM, as your browser allows.',
      'Set Play the animation and At least this long (seconds).',
      'Pick a Scale and a background for transparent GIFs, then press Convert to video.',
    ],
    faq: [
      { q: 'Why is there no MP4 option on my device?', a: 'The list shows the formats your browser can record. Some browsers offer only WebM; try a current version of Chrome, Edge or Safari for MP4.' },
      { q: 'Can I post the video as a WhatsApp or Instagram status?', a: 'Yes, choose MP4 if it is offered, since these apps accept it most reliably. For a tiny GIF use 2× or 3× so that it does not look blurred on a phone screen.' },
    ],
    more: [
      {
        h: 'How often a short GIF repeats',
        p: [
          'The animation always plays in full, so the video can be a little longer than the minimum. With the default of 3 seconds:',
        ],
        table: {
          head: ['GIF length', 'Plays', 'Video length'],
          rows: [
            ['0.8 s', '4', '3.2 s'],
            ['1.2 s', '3', '3.6 s'],
            ['2.5 s', '2', '5 s'],
            ['4 s', '1', '4 s'],
          ],
        },
      },
      {
        h: 'What changes in the video',
        p: [
          'Video has no transparent pixels, so clear areas are filled with the background colour you choose. It does not loop by itself either: on a website add the loop attribute to the video tag. The recording runs in real time, so a 20-second result takes about 20 seconds while the tab stays visible.',
        ],
      },
    ],
  },
  'audio-metadata-editor': {
    steps: [
      'Drop an MP3 file on the tool to see its present tags.',
      'Correct Title, Artist, Album, Year, Track number and the other fields.',
      'Press Choose cover image to add album art.',
      'Tick Name the file “Artist - Title.mp3” if you like, then press Save MP3.',
    ],
    faq: [
      { q: 'Why are only MP3 files supported?', a: 'ID3 tags belong to MP3. FLAC, OGG and M4A files store their details in a different way, so writing ID3 into them could break playback.' },
      { q: 'Why does my car stereo show strange signs instead of Hindi?', a: 'Many older stereos have no Devanagari letters. The tag itself is correct, so your phone shows it properly. For the car, write the title in English letters.' },
    ],
    more: [
      {
        h: 'MP3 tag names and what to enter',
        p: [
          'When one album shows up as ten albums on your phone, the usual reason is a different singer in Artist for each song. Put the singers there, but the same name in Album artist for every track.',
        ],
        table: {
          head: ['Field', 'ID3 code', 'Example'],
          rows: [
            ['Title', 'TIT2', 'Song name only, no website'],
            ['Artist', 'TPE1', 'Singers of this song'],
            ['Album artist', 'TPE2', 'Various Artists'],
            ['Track number', 'TRCK', '3/12'],
            ['Year', 'TYER', '2026'],
            ['Genre', 'TCON', 'Bollywood, Devotional'],
            ['Cover art', 'APIC', 'Square JPG, up to 1000 px'],
            ['Lyrics', 'USLT', 'Plain text'],
          ],
        },
      },
    ],
  },
  'white-noise-mixer': {
    steps: [
      'Tap a mix such as Rainy night, Beach, Focus or Baby sleep.',
      'Press Play and move the slider of each sound.',
      'Choose a sleep timer from 5 minutes to 8 hours.',
      'To keep the mix, pick a Length and press Download mix.',
    ],
    faq: [
      { q: 'What is the difference between white, pink and brown noise?', a: 'White noise has equal energy at every frequency and sounds like hiss. Pink noise is softer, like steady rain, and brown noise is deeper still, like a distant waterfall.' },
      { q: 'Does the sound continue when the phone screen is off?', a: 'Often, but some phones stop pages in the background to save battery. If yours does, save the mix as a file and play it in a music app.' },
    ],
    more: [
      {
        h: 'Sound mixes to start from',
        p: [
          'These are the levels behind the presets. Change one slider at a time, because a layer that is just barely audible is often what makes the mix feel natural.',
        ],
        table: {
          head: ['Mix', 'Sounds and levels'],
          rows: [
            ['Rainy night', 'Rain 65%, distant thunder 45%, wind 15%'],
            ['Beach', 'Ocean waves 75%, wind 20%'],
            ['Campsite', 'Campfire 65%, wind 20%, stream 20%'],
            ['Forest stream', 'Stream 65%, wind 25%'],
            ['Focus', 'Brown noise 60%, rain 20%'],
            ['Baby sleep', 'Pink noise 45%, fan 45%'],
          ],
        },
      },
      {
        h: 'Using a saved mix at night',
        p: [
          'A downloaded file runs for 1, 2, 5 or 10 minutes with a soft start and end. Put it on repeat in your music player and you can switch the browser off. The longest file has the fewest fades. Keep the phone away from the pillow and play it no louder than quiet talk.',
        ],
      },
    ],
  },
  'add-music-to-video': {
    steps: [
      'Drop your video, then use Choose the music file for the song.',
      'Set Music volume and Original video sound.',
      'Enter Start the song at, and the Fade in and Fade out times.',
      'Play the preview, then press Add music and keep the tab open.',
    ],
    faq: [
      { q: 'How do I replace the original sound completely?', a: 'Set "Original video sound" to 0%. Only your music will be in the finished video.' },
      { q: 'Why does saving take as long as the video?', a: 'The browser plays the video and records it with the new sound in real time. A two-minute clip needs about two minutes, and the tab has to stay visible.' },
    ],
    more: [
      {
        h: 'Volume settings that suit common videos',
        p: [
          'Start the song at the chorus rather than the intro. If it begins at 0:30 and is shorter than the video, it jumps back to 0:30 each time and not to the beginning.',
        ],
        table: {
          head: ['Video', 'Original sound', 'Music', 'Fade out'],
          rows: [
            ['Person talking', '100%', '10 to 20%', '2 s'],
            ['Travel clip with some street noise', '40%', '60%', '3 s'],
            ['Product or food shots', '0%', '80%', '2 s'],
            ['Function or wedding highlights', '30%', '80%', '4 s'],
          ],
        },
      },
      {
        h: 'Music you may use',
        p: [
          'Buying or streaming a film song does not give you the right to publish it in your own video. Platforms can mute the video or block it. Use the music library inside the app you post to, royalty-free tracks with a clear licence, or your own recording.',
        ],
      },
    ],
  },
  'video-blur-background': {
    steps: [
      'Drop your video on the tool.',
      'Choose the New shape, for example 9:16 portrait (stories, shorts), and the Resolution.',
      'Set Blur strength and Darken background, or switch to Solid color.',
      'Adjust Video size if you want it larger, then press Create video.',
    ],
    faq: [
      { q: 'Is any part of my video cut off?', a: 'No, not at the default size of 100%. If you raise the video size above 100%, the edges move outside the frame and are cropped.' },
      { q: 'How strong should the blur be?', a: 'Strong enough that nobody tries to recognise the picture behind. The default 24 with 20% darkening suits most clips. Use more when the background holds text or bright lights.' },
    ],
    more: [
      {
        h: 'Output size for each shape',
        p: [
          'At the default 720 px for the short side:',
        ],
        table: {
          head: ['Shape', 'Pixels', 'Where it is used'],
          rows: [
            ['16:9', '1280 × 720', 'YouTube, TV, laptop'],
            ['9:16', '720 × 1280', 'Stories, reels, shorts'],
            ['1:1', '720 × 720', 'Feed posts'],
            ['4:5', '720 × 900', 'Tall feed posts'],
            ['4:3', '960 × 720', 'Older TVs, projectors'],
            ['21:9', '1680 × 720', 'Wide cinema look'],
          ],
        },
      },
      {
        h: 'How much of the frame your video fills',
        p: [
          'A 9:16 phone clip placed in a 16:9 frame covers only 32% of the width, and the blur fills the other 68%. The same is true the other way round. If faces look too small, raise Video size to 120 or 130% and accept a small crop at the top and bottom.',
        ],
      },
    ],
  },
  'video-brightness': {
    steps: [
      'Choose the clip that is too dark or dull.',
      'Move Brightness, Contrast and Saturation while the preview shows the original on the left half.',
      'Scrub to the darkest and the brightest scene and check both.',
      'Press Save adjusted video.',
    ],
    faq: [
      { q: 'How do I make a video black and white?', a: 'Set saturation to 0%. Raising contrast to around 115% often gives a stronger black-and-white look.' },
      { q: 'Can I brighten only one part of the video?', a: 'Not on this page, the values apply to the whole clip. Cut out the dark section with a video trimmer, adjust it here and merge the pieces again.' },
    ],
    more: [
      {
        h: 'Starting values for a dark or dull video',
        p: [
          '100% means no change.',
        ],
        table: {
          head: ['Problem', 'Brightness', 'Contrast', 'Saturation'],
          rows: [
            ['Indoor clip, too dark', '130%', '110%', '110%'],
            ['Night street', '150%', '115%', '90%'],
            ['Hazy or foggy view', '95%', '130%', '120%'],
            ['Washed out by sun', '85%', '115%', '115%'],
            ['Colours too strong', '100%', '100%', '75%'],
          ],
        },
      },
      {
        h: 'Why white areas lose their detail',
        p: [
          'Brightness multiplies every pixel, and nothing can go above full white. At 130% everything that was brighter than 77% becomes pure white, so clouds and white shirts turn into flat patches. A very dark scene also shows more grain when raised, because the noise is multiplied as well.',
        ],
      },
    ],
  },
  'video-loop': {
    steps: [
      'Drop your clip on the tool.',
      'Choose Number of plays or Target length.',
      'Slide Play it from 2 to 30 times, or type At least this long (seconds).',
      'Untick Keep the sound if a repeated noise would disturb, then press Loop video.',
    ],
    faq: [
      { q: 'Why can I see a jump at each repeat?', a: 'The last and first frames do not match. Trim the clip so both ends look alike, or reverse a copy and merge the two for a boomerang effect.' },
      { q: 'Can I loop only a part of the video?', a: 'Cut that part out first with Trim Video, then loop the short clip here.' },
    ],
    more: [
      {
        h: 'Plays needed to reach one minute',
        p: [
          'With Target length the last play is never cut, so the result can be a little longer than you asked for. Divide the target by the clip length and round up.',
        ],
        table: {
          head: ['Clip', 'Plays for 60 s', 'Real length'],
          rows: [
            ['7 s', '9', '63 s'],
            ['8 s', '8', '64 s'],
            ['12 s', '5', '60 s'],
            ['25 s', '3', '75 s'],
            ['45 s', '2', '90 s'],
          ],
        },
      },
      {
        h: 'For a shop screen or a stall',
        p: [
          'Most TVs with a USB port can repeat a single file, so a loop of 5 to 10 minutes is long enough. Saving takes as long as the finished video runs. MP4 is the safest format for TVs, and a clip without sound avoids a jump in the audio at each repeat.',
        ],
      },
    ],
  },
  'video-text-overlay': {
    steps: [
      'Drop your video and type your words under Text.',
      'Drag the text on the preview, then set the Font, Text size, colour and Background.',
      'Enter Show from and Show until in seconds, or leave the end empty.',
      'Choose an Animation and press Add text to video.',
    ],
    faq: [
      { q: 'Can I add several texts at different times?', a: 'Export the video and open the result again to add another text. For many timed lines, write them in the Subtitle Editor and use Burn Subtitles instead.' },
      { q: 'Can I write in Hindi or another Indian language?', a: 'Yes. The text is drawn with the fonts of your device, and current phones and computers include Hindi letters. Impact and Typewriter have none, so another font fills in there.' },
    ],
    more: [
      {
        h: 'Text size and position that stay readable',
        p: [
          'On a 1080p video 8% is 86 pixels high. Keep the lower fifth of a vertical video free, because apps cover it with the caption and buttons.',
        ],
        table: {
          head: ['Use', 'Text size', 'Vertical position', 'Background'],
          rows: [
            ['Title at the start', '10 to 12%', '40%', 'Shadow'],
            ['Name of a speaker', '5%', '78%', 'Box'],
            ['Hook on a reel', '9%', '20%', 'Outline'],
            ['Offer or price', '8%', '70%', 'Box'],
            ['Source or date', '3%', '6%', 'Shadow'],
          ],
        },
      },
      {
        h: 'How long to show a line',
        p: [
          'Read the text aloud twice at a calm pace. That is about the right time for viewers who also watch the picture. The Typewriter animation adds 18 letters a second, so a 40-letter line needs 2.2 seconds before it is complete.',
        ],
      },
    ],
  },
  'video-to-webm': {
    steps: [
      'Choose the MP4, MOV or other video to convert.',
      'Choose the Codec, usually VP9.',
      'Set the Resolution, Maximum frame rate and Quality.',
      'Press Convert to WebM and keep the tab visible until it is done.',
    ],
    faq: [
      { q: 'Which codec should I choose?', a: 'VP9 suits most websites and apps. Pick VP8 only for very old browsers, and AV1 when file size matters most and your viewers use recent devices.' },
      { q: 'Does WebM play on an iPhone?', a: 'Current versions of iOS play it in Safari, older ones do not. That is the reason to offer an MP4 copy as well.' },
    ],
    more: [
      {
        h: 'WebM file size per minute',
        p: [
          'These are the target sizes for the picture. Calm scenes come out smaller, and sound adds a little. Lowering 1080p to 720p saves more than half, which hardly shows in a small player on a web page.',
        ],
        table: {
          head: ['Resolution', 'Small file', 'Balanced', 'High quality'],
          rows: [
            ['1080p', '17 MB', '42 MB', '84 MB'],
            ['720p', '7 MB', '19 MB', '37 MB'],
            ['480p', '3 MB', '8 MB', '17 MB'],
            ['360p', '2 MB', '5 MB', '9 MB'],
          ],
        },
      },
      {
        h: 'Using it on a website',
        p: [
          'Place the WebM first and an MP4 of the same clip second inside the video tag. Browsers take the first source they can play. A silent background clip needs the attributes muted, autoplay, loop and playsinline, or phones will not start it.',
        ],
      },
    ],
  },
  'video-watermark': {
    steps: [
      'Choose the video you want to mark.',
      'Choose Text or Logo under Watermark type and type your name or add the image.',
      'Set Size, Opacity, Position and Rotation, or drag it on the preview.',
      'Press Add watermark.',
    ],
    faq: [
      { q: 'Which logo file works best?', a: 'A PNG with a transparent background. Choose Logo as the watermark type, then add the image. It keeps its proportions at every size.' },
      { q: 'Can I remove a watermark later?', a: 'No, it becomes part of the picture. Keep the original file without the mark, so that you can export a clean version for the client.' },
    ],
    more: [
      {
        h: 'Watermark settings for three purposes',
        p: [
          'A mark in a corner tells people who made the clip. A mark across the frame protects a sample that you have not been paid for yet. Decide which of the two you need before you choose the opacity.',
        ],
        table: {
          head: ['Purpose', 'Position', 'Size', 'Opacity'],
          rows: [
            ['Brand on social posts', 'Top right', '15 to 20%', '60 to 80%'],
            ['Preview for a client', 'Tiled, rotated -30°', '25%', '20 to 25%'],
            ['Photographer or editor credit', 'Bottom left', '20 to 25%', '50%'],
          ],
        },
      },
      {
        h: 'Places that apps cover',
        p: [
          'On vertical videos the buttons sit at the right edge and the caption at the bottom, so a mark at the bottom right disappears behind them. Top left or top right is safer there. On landscape videos keep the bottom free for the player bar.',
        ],
      },
    ],
  },
  'teleprompter': {
    title: 'Online Teleprompter with Mirror and Speed',
    faq: [
      { q: 'What reading speed should I start with?', a: 'Most presenters speak at 120 to 150 words per minute. Start at 130, read a paragraph aloud and adjust with the up and down arrow keys.' },
      { q: 'Can I control it with a Bluetooth remote?', a: 'Yes, if the remote sends normal keys. Space starts and stops the text, up and down change the speed, left and right move one line, and F opens full screen.' },
    ],
    more: [
      {
        h: 'How many words for a 1, 2 or 5 minute speech',
        p: [
          'Count your script against this table before you record. Numbers and English terms in a Hindi script take longer to say than they look.',
        ],
        table: {
          head: ['Script', 'Slow, 110 a minute', 'Normal, 130', 'Quick, 150'],
          rows: [
            ['150 words', '1.4 min', '1.2 min', '1 min'],
            ['300 words', '2.7 min', '2.3 min', '2 min'],
            ['500 words', '4.5 min', '3.8 min', '3.3 min'],
            ['750 words', '6.8 min', '5.8 min', '5 min'],
            ['1,000 words', '9.1 min', '7.7 min', '6.7 min'],
          ],
        },
      },
      {
        h: 'Keeping your eyes on the camera',
        p: [
          'Viewers notice when your eyes move from left to right. Use a narrow column with Side margins of 25% or more and larger text, so that each line has only four or five words. Stand at least 1.5 metres from the screen, and keep the reading line as near to the lens as you can.',
        ],
      },
    ],
  },
  'video-screenshot': {
    steps: [
      'Drop a video on the tool.',
      'Play it to the scene, then use Previous frame and Next frame to find the sharpest moment.',
      'Choose PNG, JPG or WebP and the Size.',
      'Press Take screenshot, or Copy frame to paste it elsewhere. Download all (ZIP) saves a series.',
    ],
    faq: [
      { q: 'Which format should I choose?', a: 'PNG keeps every detail and suits screen recordings with text. JPG and WebP files are much smaller and look the same for camera footage.' },
      { q: 'Can I take a screenshot from a YouTube link?', a: 'No, the page needs a video file from your device. For your own uploads, download the file from your channel first.' },
    ],
    more: [
      {
        h: 'Screenshot size and how large you can print it',
        p: [
          'A frame has far fewer pixels than a photo from the same phone. The last column is the size at 300 DPI, where it still looks sharp in the hand. Double size adds pixels but no detail.',
        ],
        table: {
          head: ['Video', 'Pixels', 'Megapixels', 'Sharp print'],
          rows: [
            ['720p', '1280 × 720', '0.9', '10.8 × 6.1 cm'],
            ['1080p', '1920 × 1080', '2.1', '16.3 × 9.1 cm'],
            ['4K', '3840 × 2160', '8.3', '32.5 × 18.3 cm'],
          ],
        },
      },
      {
        h: 'Getting a frame without motion blur',
        p: [
          'Look for the moment when the movement stops: the top of a jump, the end of a gesture, the second before a turn. The S key takes a shot, and comma and full stop step through the frames, so you can save several neighbours and keep the best.',
        ],
      },
    ],
  },
  'srt-to-vtt': {
    steps: [
      'Paste the subtitles or press Open to choose an .srt file.',
      'Tick Keep cue numbers if your player needs them.',
      'Check the first and last time under the result.',
      'Copy the text or download subtitles.vtt.',
    ],
    faq: [
      { q: 'How do I use the VTT file on a web page?', a: 'Put it inside the video element: <track kind="captions" src="subtitles.vtt" srclang="en" default>. The file must come from the same site unless cross-origin access is set up.' },
      { q: 'Can I convert it back to SRT?', a: 'Yes, with the VTT to SRT Converter. Colours that were removed here cannot be restored, so keep the original SRT file.' },
    ],
    more: [
      {
        h: 'SRT and VTT format compared',
        p: [
          'The two formats are close, so the change is small but strict: with a missing first line or a comma in a time the browser shows no captions at all, and no error on the page. Save the file as UTF-8, or Hindi letters turn into odd signs.',
        ],
        table: {
          head: ['Part', 'SRT', 'WebVTT'],
          rows: [
            ['First line', '1', 'WEBVTT'],
            ['Time', '00:01:05,250', '00:01:05.250'],
            ['Cue number', 'Required', 'Optional'],
            ['Bold, italic', '<b>, <i>', '<b>, <i>'],
            ['Font colour', '<font color>', 'Not supported, removed'],
            ['Position', 'No standard', 'align, line, position'],
          ],
        },
      },
    ],
  },
  'subtitle-editor': {
    faq: [
      { q: 'How long should a subtitle stay on screen?', a: 'A common guideline is one to seven seconds, at no more than about 17 to 21 characters per second. The editor warns you above 21.' },
      { q: 'Can I put the subtitles inside the video file?', a: 'Save the SRT here, then open the video in Burn Subtitles into Video, which draws the text into the picture. Most video sites also accept the SRT as a separate upload, which viewers can switch off.' },
    ],
    more: [
      {
        h: 'How long a subtitle must stay to be readable',
        p: [
          'Count letters and spaces of both lines together. If a line needs more time than the speaker gives you, shorten the words rather than rushing the reader. Viewers do not need every “well” and “you know”.',
        ],
        table: {
          head: ['Characters', 'Easy, 17 a second', 'Limit, 21 a second'],
          rows: [
            ['20', '1.2 s', '1 s'],
            ['42, one full line', '2.5 s', '2 s'],
            ['60', '3.5 s', '2.9 s'],
            ['84, two full lines', '4.9 s', '4 s'],
          ],
        },
      },
      {
        h: 'A quick way to time a new video',
        p: [
          'Press Add subtitle for each sentence and type the text first. Then play the video and click Set in when the sentence starts and Set out when it ends. Split divides a long entry in two and shares out the time by the number of letters. Undo brings back up to 100 steps.',
        ],
      },
    ],
  },
  'subtitle-shifter': {
    steps: [
      'Paste the subtitles or open an SRT or VTT file.',
      'Choose Shift all, Fix frame rate or Match two points under Adjust.',
      'Enter the seconds, for example 1.5 for later or -1.5 for earlier. Only subtitles after limits it to the rest of the film.',
      'Download the file and test it at the start and near the end.',
    ],
    faq: [
      { q: 'What does a 25 to 23.976 fps fix do?', a: 'It multiplies every time by 25 / 23.976, about 1.043. Use it when subtitles made for a 25 fps version run ahead of a 23.976 fps film.' },
      { q: 'My subtitles are right until the break and late afterwards. What now?', a: 'An extra scene or advertisement was cut out. Use Shift all with a negative number and enter the time of the break in Only subtitles after, so the first part stays as it is.' },
    ],
    more: [
      {
        h: 'How far subtitles drift with the wrong frame rate',
        p: [
          'Play the film at one hour and compare. If the subtitles are off by roughly one of these amounts there but right at the start, choose the pair under Fix frame rate. A plus sign means that the corrected time is later.',
        ],
        table: {
          head: ['Subtitle rate to video rate', 'At 10 min', 'At 1 hour', 'At 2 hours'],
          rows: [
            ['25 to 23.976', '+25.6 s', '+2 min 34 s', '+5 min 8 s'],
            ['23.976 to 25', '-24.6 s', '-2 min 27 s', '-4 min 55 s'],
            ['25 to 24', '+25 s', '+2 min 30 s', '+5 min'],
            ['24 to 25', '-24 s', '-2 min 24 s', '-4 min 48 s'],
            ['29.97 to 30', '-0.6 s', '-3.6 s', '-7.2 s'],
          ],
        },
      },
    ],
  },
  'subtitle-to-text': {
    steps: [
      'Paste the captions, or press Open for an SRT or VTT file.',
      'Choose Paragraphs or One line per subtitle.',
      'Set New paragraph after a pause of, and tick what should be removed, such as sound descriptions or repeated lines.',
      'Copy the transcript or download it as text.',
    ],
    faq: [
      { q: 'Can I keep the times?', a: 'Yes. Turn on "Add timestamps" to put the start time before each paragraph or line.' },
      { q: 'How do I get the subtitle file of my own YouTube video?', a: 'Open YouTube Studio, go to Subtitles, choose the video and download the captions from the menu. Then open that file here.' },
    ],
    more: [
      {
        h: 'Before and after: automatic captions',
        p: [
          'Automatic captions roll upwards, so each line is stored twice. Removing repeats and [music] turns four subtitles into two clean lines.',
        ],
        table: {
          head: ['In the file', 'In the transcript'],
          rows: [
            ['1 s: so today we are going', 'so today we are going to make lemonade'],
            ['3 s: so today we are going, to make lemonade', ''],
            ['5 s: to make lemonade, [music]', ''],
            ['11 s: cut three lemons', 'cut three lemons (new paragraph)'],
          ],
        },
      },
      {
        h: 'Choosing the pause length',
        p: [
          'Two seconds suits talks and lessons. For an interview, try 1 second, so that question and answer land in separate paragraphs. A film with long silent scenes needs 4 or 5 seconds, or the text falls apart into many short pieces. Punctuation is not added, so automatic captions still need full stops by hand.',
        ],
      },
    ],
  },
  'vtt-to-srt': {
    steps: [
      'Paste the captions or press Open to choose a .vtt file.',
      'Tick Remove all formatting tags if your TV shows <i> as text.',
      'Check the number of subtitles and the time of the last one.',
      'Download subtitles.srt.',
    ],
    faq: [
      { q: 'Will bold and italic text survive?', a: 'Yes, unless you tick "Remove all formatting tags". Most players understand <b> and <i> in SRT files, but some TVs show them as plain text.' },
      { q: 'Hindi subtitles show boxes or odd signs on my TV. Why?', a: 'The file is saved as UTF-8, which is right for Hindi, but some TVs lack the font or expect an older encoding. Look for a subtitle language or encoding setting in the TV menu, or play the film in VLC.' },
    ],
    more: [
      {
        h: 'What happens to each line of a VTT file',
        p: [
          'To play the SRT from a USB stick, give it the same name as the video, for example film.mp4 and film.srt, and put both in one folder. Most TVs and VLC then load it without asking.',
        ],
        table: {
          head: ['In the VTT', 'In the SRT'],
          rows: [
            ['WEBVTT', 'Left out'],
            ['NOTE Example captions', 'Left out'],
            ['intro', 'Replaced by the number 1'],
            ['00:01.000 --> 00:03.500 align:center', '00:00:01,000 --> 00:00:03,500'],
            ['<v Asha>Today we are making <i>lemonade</i>', 'Today we are making <i>lemonade</i>'],
          ],
        },
      },
    ],
  },
  'audio-visualizer': {
    steps: [
      'Drop your audio file on the tool.',
      'Choose a Style, such as Mirrored bars, Circle or Waveform line, and the Video size.',
      'Type the Title and Subtitle, pick the colors and add a cover image if you want one.',
      'Press Play to check, then Create video and keep the tab visible.',
    ],
    faq: [
      { q: 'Can I make a short teaser from a long episode?', a: 'Yes. Enter the number of seconds under "Record only the first". To use another part, cut it out with the Audio Trimmer first.' },
      { q: 'Will the sound quality change?', a: 'The sound is encoded again for the video, so it is not identical to the original. Start from a WAV or a high-bitrate MP3 to keep the loss small.' },
    ],
    more: [
      {
        h: 'Video size and style by platform',
        p: [
          'Recording runs in real time, so a 30-minute episode needs half an hour. For long talks many people post a 60-second teaser and link to the full recording.',
        ],
        table: {
          head: ['Where it goes', 'Video size', 'Style that suits it'],
          rows: [
            ['YouTube', '1920 × 1080', 'Mirrored bars with a cover image'],
            ['Status, reels, shorts', '720 × 1280', 'Circle around a logo'],
            ['Feed post', '1080 × 1080', 'Circle or bars'],
            ['Slides or a quick preview', '1280 × 720', 'Waveform line'],
          ],
        },
      },
      {
        h: 'Making the bars move well',
        p: [
          'Speech has less bass than music, so its bars can look flat. Raise Movement to 140% or more and lower Smoothness to about 60% to make them react to each word. For songs, more smoothness looks calmer. If the title is hard to read over a photo, raise Darken the image.',
        ],
      },
    ],
  },
  'pdf-editor': {
    steps: [
      'Drop your PDF on the tool. The pages open with a toolbar on top.',
      'Choose a tool such as Text, Image, Sign, Draw, Highlight or Whiteout and click or drag on the page.',
      'Use the buttons in the page list to rotate, move, insert or delete pages.',
      'Press Save PDF.',
    ],
    more: [
      {
        h: 'How to change a date or name in a PDF',
        p: [
          'Pick Whiteout and drag a box over the old text. Then pick Text, click on the same spot and type the new wording. Compare the letter size with the words beside it: most letters and forms use 10 to 12 pt. Change it with the size list while the text is selected.',
          'The old words stay in the file below the white box and can be found by searching. For a number that must really be gone, use the Redact PDF tool instead.',
        ],
      },
      {
        h: 'Keyboard shortcuts',
        p: [
          'These keys switch the tool while no text box is active.',
        ],
        table: {
          head: ['Key', 'Tool', 'Key', 'Tool'],
          rows: [
            ['V', 'Select and move', 'T', 'Text'],
            ['R', 'Rectangle', 'E', 'Ellipse'],
            ['L', 'Line', 'A', 'Arrow'],
            ['D', 'Draw', 'H', 'Highlight'],
            ['W', 'Whiteout', 'N', 'Note'],
            ['Del', 'Delete selected', 'Ctrl+Z', 'Undo'],
          ],
        },
      },
    ],
  },
  'pdf-sign': {
    steps: [
      'Drop the PDF you need to sign.',
      'Press Create signature and choose Draw, Type or Upload, then Use signature.',
      'Click on the page to place it, drag it into position and pull a corner to resize.',
      'Add Initials, Date or Text where needed and press Save signed PDF.',
    ],
    more: [
      {
        h: 'Draw, type or upload: which signature looks best',
        p: [
          'A drawn signature made with a mouse rarely looks like yours. If a bank or an office compares signatures, upload a photo of the real one.',
        ],
        table: {
          head: ['Method', 'Good for', 'Tip'],
          rows: [
            ['Draw', 'Phone or tablet', 'Turn the phone sideways and write large'],
            ['Type', 'Quick approvals', 'Eight handwriting styles to choose from'],
            ['Upload', 'Matching your signature on paper', 'Black pen, white paper, daylight, no shadow'],
          ],
        },
      },
      {
        h: 'Before you send the file',
        p: [
          'Zoom in and check that the signature does not cover printed text. Sign every page that asks for it, often each page of a rent agreement and not only the last. Keep the unsigned original as well. A saved signature stays in this browser, so press Forget on a shared computer.',
        ],
      },
    ],
  },
  'images-to-pdf': {
    title: 'Images to PDF: JPG, PNG and Photos in One File',
    steps: [
      'Drop your pictures on the tool, or choose several at once.',
      'Drag them into order, or press A→Z, and rotate any that lie on their side.',
      'Choose the page size, Orientation, margin and Image placement.',
      'Tick Compress images for a smaller file, type a name and press Convert to PDF.',
    ],
    faq: [
      { q: 'Are my photos uploaded anywhere?', a: 'No. The browser reads the pictures and builds the PDF on your own device, so an ID card or a bank paper does not reach a server.' },
      { q: 'How do I keep the PDF small enough for a form?', a: 'Tick Compress images and lower JPEG quality to about 60%. If the form names an exact limit in KB, use Images to PDF Under a KB Limit, which works towards that figure.' },
      { q: 'How do I make a page without white borders?', a: 'Set the page size to Same as image. Each page then takes the exact shape of its picture.' },
    ],
    more: [
      {
        h: 'Print quality of photos on an A4 page',
        p: [
          'With a 10 mm margin and Fit, the picture is made as large as the page allows. The result is sharp in print from about 200 DPI, and text needs 150 DPI or more to be easy to read.',
        ],
        table: {
          head: ['Picture', 'Printed size', 'Resolution'],
          rows: [
            ['Phone photo, 3000 × 4000 px', '190 × 253 mm', '401 DPI'],
            ['A4 scan, 2480 × 3508 px', '190 × 269 mm', '332 DPI'],
            ['Phone screenshot, 1080 × 1920 px', '156 × 277 mm', '176 DPI'],
            ['Forwarded photo, 1600 × 1200 px', '253 × 190 mm', '160 DPI'],
            ['Old picture, 800 × 600 px', '253 × 190 mm', '80 DPI'],
          ],
        },
      },
    ],
  },
  'pdf-organizer': {
    steps: [
      'Drop one or more PDFs. Every page appears as a thumbnail.',
      'Click pages to select them, then drag them, or use the buttons to rotate, duplicate or delete.',
      'Press Insert blank or Add PDF to put in further pages.',
      'Type a file name and press Save PDF.',
    ],
    faq: [
      { q: 'Can I combine pages of different sizes?', a: 'Yes, each page keeps its own size, for example A4 letters with a wide drawing in between. Use Resize PDF Pages afterwards if all of them have to be A4.' },
      { q: 'Can I undo a deleted page?', a: 'Yes. Press Ctrl+Z or the undo button until you save. The file on your disk is never changed, because saving creates a new one.' },
      { q: 'Does the PDF leave my computer?', a: 'No, the thumbnails and the new file are made by your browser.' },
    ],
    more: [
      {
        h: 'Page jobs and the quickest way to do them',
        p: [
          'The selected pages are moved together and keep their order. If nothing is selected, Reverse works on the whole document.',
        ],
        table: {
          head: ['Job', 'How'],
          rows: [
            ['Move the annexures to the end', 'Select them, drag them behind the last page'],
            ['Turn sideways scans', 'Select the pages, press rotate once or twice'],
            ['Remove blank scan pages', 'Select them, delete'],
            ['Put a certificate after page 3', 'Add PDF, then drag the new page'],
            ['Start each chapter on a right-hand page', 'Insert blank after a chapter that ends on an odd page'],
            ['Fix a stack scanned last page first', 'Reverse'],
          ],
        },
      },
    ],
  },
  'pdf-split': {
    steps: [
      'Drop the PDF you want to split.',
      'Choose Custom ranges, Every page, Every N pages, Equal parts or Click to split.',
      'Fill in the ranges, such as 1-3, 4-8, 9-last, and check the preview.',
      'Change the file name pattern if you like and press Split PDF.',
    ],
    more: [
      {
        h: 'What a 12-page PDF turns into',
        p: [
          'Pages may appear in more than one range, which is handy when every part needs the same cover. Pages that you do not name are left out.',
        ],
        table: {
          head: ['Mode', 'You enter', 'Files you get'],
          rows: [
            ['Custom ranges', '1-3, 4-12', 'Pages 1 to 3 and pages 4 to 12'],
            ['Custom ranges', '1-1, 5-last', 'The cover, and pages 5 to 12'],
            ['Every page', 'Nothing', '12 files with one page each'],
            ['Every N pages', '5', 'Pages 1 to 5, 6 to 10, 11 to 12'],
            ['Equal parts', '3', 'Three files with 4 pages each'],
            ['Click to split', 'Click pages 2 and 7', 'Pages 1 to 2, 3 to 7, 8 to 12'],
          ],
        },
      },
      {
        h: 'Names for the new files',
        p: [
          'In the name field, {name} stands for the original file name and {n} for the number of the part. For a file called salary.pdf the pattern {name}-part-{n} gives names that start with salary-part. Type Slip-{n} to get short names without the original title.',
        ],
      },
    ],
  },
  'pdf-to-images': {
    steps: [
      'Drop your PDF. All pages are selected at first.',
      'Click thumbnails to leave pages out.',
      'Choose PNG, JPG or WebP, the DPI and the Quality.',
      'Press Convert to images, then download single pictures or the ZIP.',
    ],
    more: [
      {
        h: 'Pixel size of an A4 page at each DPI',
        p: [
          'Doubling the DPI gives four times as many pixels. 600 DPI is worth it only for fine line drawings or for cropping a small part.',
        ],
        table: {
          head: ['DPI', 'Pixels', 'Megapixels', 'Use'],
          rows: [
            ['72', '595 × 842', '0.5', 'Small preview'],
            ['96', '794 × 1123', '0.9', 'Website'],
            ['150', '1240 × 1754', '2.2', 'Phone, chat, slides'],
            ['200', '1654 × 2339', '3.9', 'Reading small print'],
            ['300', '2480 × 3508', '8.7', 'Printing'],
            ['600', '4961 × 7016', '34.8', 'Drawings, enlargements'],
          ],
        },
      },
    ],
  },
  'password-generator': {
    steps: [
      'Slide the Length to at least 16.',
      'Tick the character types the website allows and edit Symbols to use if it rejects some.',
      'Set How many passwords and look at Strength and Time to crack.',
      'Copy one and save it in a password manager before you use it.',
    ],
    more: [
      {
        h: 'How long it takes to crack a password',
        p: [
          'The table assumes a stolen password database and 10 billion guesses a second, for random passwords. A name with a birth year falls much sooner, because attackers try such patterns first. These are the times the page itself shows. It rounds the entropy down to whole bits, so the exact average can be up to twice as long.',
        ],
        table: {
          head: ['Length', 'Digits only', 'Small letters', 'Letters and digits', 'With symbols'],
          rows: [
            ['8', 'Instantly', '7 seconds', '2 hours', '8 hours'],
            ['10', 'Instantly', '2 hours', '11 months', '7 years'],
            ['12', '27 seconds', '1 month', '4 thousand years', '30 thousand years'],
            ['16', '5 days', '60 thousand years', 'Not feasible', 'Not feasible'],
          ],
        },
      },
      {
        h: 'When a website refuses the password',
        p: [
          'Some bank and government sites allow only certain symbols or 15 characters at most. Edit the symbol list to the ones named on the page, for example @#$, and shorten the length. If you have to type it on a TV remote or read it out on the phone, tick Exclude look-alikes.',
        ],
      },
    ],
  },
  'pascal-case': {
    steps: [
      'Paste one name per line, in any style.',
      'Read the PascalCase version on the right.',
      'Copy the list or download it.',
      'Press Use output as input if you want to edit the result further.',
    ],
    more: [
      {
        h: 'PascalCase examples',
        p: [
          'Digits stay attached to the word before them, and accents are kept, so café menu gives CaféMenu. A class or component name must not begin with a digit in most languages, so rename “2fa code” by hand, for example to TwoFactorCode.',
        ],
        table: {
          head: ['Input', 'PascalCase', 'camelCase for comparison'],
          rows: [
            ['get_user_by_id', 'GetUserById', 'getUserById'],
            ['user-profile', 'UserProfile', 'userProfile'],
            ['XMLHttpRequest', 'XmlHttpRequest', 'xmlHttpRequest'],
            ['invoice PDF url', 'InvoicePdfUrl', 'invoicePdfUrl'],
            ['item id 42', 'ItemId42', 'itemId42'],
            ['OAuth2Token', 'OAuth2Token', 'oAuth2Token'],
            ['2fa code', '2faCode', '2faCode'],
          ],
        },
      },
    ],
  },
  'acronym-generator': {
    steps: [
      'Type your phrases, one per line.',
      'Tick Skip small words to leave out of, the and and.',
      'Choose capitals or small letters, a Separator and Letters per word.',
      'Untick Show the full phrase for the short forms only, then copy them.',
    ],
    faq: [
      { q: 'Should small words be included?', a: 'Usage differs. "IIT" leaves out "of", while "DOB" keeps it. Try both with the "Skip small words" option.' },
      { q: 'What is the difference between an acronym and an initialism?', a: 'An acronym is spoken as a word, like ISRO, SCUBA or LASER. An initialism is spelled out letter by letter, like SBI or GST. In daily use both are called acronyms.' },
    ],
    more: [
      {
        h: 'Acronyms with and without small words',
        p: [
          'Real names follow no fixed rule, so compare both columns. Two or three letters from each word can turn a dull name into something that can be spoken, in the way Benelux was made from three countries.',
        ],
        table: {
          head: ['Phrase', 'All words', 'Small words skipped'],
          rows: [
            ['State Bank of India', 'SBOI', 'SBI'],
            ['Goods and Services Tax', 'GAST', 'GST'],
            ['National Institute of Technology', 'NIOT', 'NIT'],
            ['Know Your Customer', 'KYC', 'KYC'],
            ['Unified Payments Interface', 'UPI', 'UPI'],
            ['Do It Yourself', 'DIY', 'DIY'],
          ],
        },
      },
    ],
  },
  'anagram-solver': {
    steps: [
      'Open Unscramble letters and type your letters, for example listen.',
      'Look at Words that use every letter, then at the shorter words.',
      'With up to 8 letters, copy or download every arrangement.',
      'Open Check two phrases to compare two texts letter by letter.',
    ],
    faq: [
      { q: 'Why is a word I know missing?', a: 'The word list covers common words only, so the page stays small. The list of arrangements is complete, so a rare word will appear there.' },
      { q: 'Is dormitory really an anagram of dirty room?', a: 'Yes. Spaces and capitals do not count, and both are made of the letters d, i, m, o, o, r, r, t and y. It is loaded as the example under Check two phrases.' },
    ],
    more: [
      {
        h: 'Common anagrams in English',
        p: [
          'These sets come from the built-in list of 3,063 words.',
        ],
        table: {
          head: ['Letters', 'Other words'],
          rows: [
            ['listen', 'silent, enlist, inlets, tinsel'],
            ['stone', 'notes, tones, onset'],
            ['heart', 'earth, hater'],
            ['least', 'steal, slate, tales, stale, teals'],
            ['danger', 'garden, ranged, gander'],
            ['triangle', 'integral, relating, altering, alerting'],
            ['players', 'replays, parsley, sparely'],
            ['study', 'dusty'],
            ['night', 'thing'],
          ],
        },
      },
      {
        h: 'How many arrangements a word has',
        p: [
          'With all letters different, 6 letters can be arranged in 720 ways and 8 letters in 40,320. Repeated letters reduce the number: banana has only 60, because the three a and the two n look the same. Nine letters would already give 362,880 lines, which is why the full list stops at 8.',
        ],
      },
    ],
  },
  'bracket-pairs-checker': {
    steps: [
      'Paste your code or formula under Code or text.',
      'Leave Ignore brackets inside “quotes” and comments ticked, unless the quotes themselves are broken.',
      'Tick Check < > too for HTML or generics.',
      'Go to the line and column in the Problem table and fix the first entry before the others.',
    ],
    faq: [
      { q: 'The reported line looks correct. Why?', a: 'The tool reports the bracket that has no partner. The missing one belongs somewhere after an unclosed bracket, or before an extra closing one, so check the lines in between.' },
      { q: 'Can it fix the brackets for me?', a: 'No. It shows where the pairs do not match, but only you know whether the bracket should close before or after a certain value. A guess could change the result of the formula without an error.' },
    ],
    more: [
      {
        h: 'Bracket errors in real snippets',
        p: [
          'The marked place is where the bracket was opened. The missing partner usually belongs a few characters later, as the last column shows.',
        ],
        table: {
          head: ['Snippet', 'Report', 'Fix'],
          rows: [
            ['=IF(A2>50,A2*0.95,A2', '"(" is never closed', 'Add ) at the end'],
            ['[78, 81, 90}', '"[" is never closed', 'Write ] before }'],
            ['(a + b]', 'Two problems', 'Change ] to )'],
            ['items[0; }', '"[" is never closed', 'Write items[0];'],
          ],
        },
      },
      {
        h: 'Counting brackets in a long Excel formula',
        p: [
          'Nested IF formulas need one closing bracket for each IF at the very end. Three nested IFs end in ))), so Deepest nesting tells you how many to expect there. Break the formula into lines with Alt+Enter in the cell, and each level becomes easier to see.',
        ],
      },
    ],
  },
  'cliche-checker': {
    steps: [
      'Paste your text or open a file.',
      'Read the marked phrases in the text.',
      'Use the Try instead column for a plainer wording.',
      'Change what does not help the reader and paste the new version to check again.',
    ],
    faq: [
      { q: 'Do I have to remove everything it finds?', a: 'No. A familiar phrase can be fine in conversation or fiction. Look at each match and ask whether a specific fact would say more.' },
      { q: 'Does it work for Hindi or Hinglish text?', a: 'No, the list is in English. It also compares fixed wording, so a reworded cliché can slip through.' },
    ],
    more: [
      {
        h: 'Office jargon and plain words',
        p: [
          'The list holds 172 phrases. These are some that turn up most in mails and job applications.',
        ],
        table: {
          head: ['Phrase', 'Write'],
          rows: [
            ['leverage', 'use'],
            ['in order to', 'to'],
            ['due to the fact that', 'because'],
            ['circle back', 'reply later'],
            ['touch base', 'talk'],
            ['low-hanging fruit', 'easy wins'],
            ['paradigm shift', 'major change'],
            ['take it to the next level', 'improve, and say how'],
            ['hit the ground running', 'start quickly'],
          ],
        },
      },
      {
        h: 'Turning a CV cliché into a fact',
        p: [
          '“Hard-working team player with a results-driven mindset” tells a recruiter nothing. “Handled 40 customer calls a day and trained three new colleagues” covers the same qualities and can be checked. When a phrase is marked, ask what you did, how often and with what result.',
        ],
      },
    ],
  },
  'headline-analyzer': {
    steps: [
      'Type a headline, or several with one per line.',
      'Read the Checks score and the table of all entries.',
      'Open the results marked Fix first, then those marked Could improve.',
      'Change the wording and watch the score move.',
    ],
    faq: [
      { q: 'Does a high score mean more clicks?', a: 'No tool can promise that. The checks cover common writing advice such as length and clear wording. Only a test with real readers shows which headline works best.' },
      { q: 'How long should a title be for Google?', a: 'Google cuts by width, not by letters. About 55 to 60 characters usually fit on a computer, fewer if you use many capitals or wide letters such as W and M.' },
    ],
    more: [
      {
        h: 'What the headline score measures',
        p: [
          'Each check has a weight, 17 points together. A pass earns all of them, a near miss half.',
        ],
        table: {
          head: ['Check', 'Weight', 'Passes when'],
          rows: [
            ['Length', '3', '35 to 65 characters'],
            ['Fits a search result', '2', 'Up to about 580 pixels wide'],
            ['Number of words', '2', '5 to 12 words'],
            ['Clear reader benefit', '2', 'How, why, tips, guide, your'],
            ['No clickbait phrase', '2', 'No “you won’t believe”'],
            ['Number, strong word, topic first, simple words, no shouting, no full stop', '1 each', 'As named'],
          ],
        },
      },
      {
        h: 'One headline improved',
        p: [
          '“Some Information About Saving Money” names no reader and no result. “7 Ways to Cut Your Electricity Bill This Summer” has a number, the word your, a clear topic and 47 characters. Change one thing at a time, so that you can see which edit helped.',
        ],
      },
    ],
  },
  'invisible-character-detector': {
    steps: [
      'Paste the text that causes trouble.',
      'Read the table with the Code, Name and Count of each hidden character.',
      'Look at the marked view to see where each one sits.',
      'Copy or download the Cleaned text.',
    ],
    faq: [
      { q: 'Will cleaning break emojis or Hindi text?', a: 'No, as long as the "Keep joiners" option is on. Joiners that belong to emojis, Indic scripts and Persian are then left alone.' },
      { q: 'How do I find these characters in Excel?', a: 'Compare =LEN(A1) with the letters you can count. TRIM does not remove a no-break space, but =SUBSTITUTE(A1,CHAR(160)," ") replaces it.' },
    ],
    more: [
      {
        h: 'Common hidden characters and where they come from',
        p: [
          'Two texts that look the same can differ by one of these, so a password is refused, a VLOOKUP finds nothing or a coupon code fails.',
        ],
        table: {
          head: ['Code', 'Name', 'Usual source', 'After cleaning'],
          rows: [
            ['U+00A0', 'No-break space', 'Web pages, Word', 'Normal space'],
            ['U+200B', 'Zero width space', 'Chat apps, web editors', 'Removed'],
            ['U+FEFF', 'Byte order mark', 'Start of saved text files', 'Removed'],
            ['U+00AD', 'Soft hyphen', 'Copied PDFs and e-books', 'Removed'],
            ['U+202E', 'Right-to-left override', 'Tricks with file names', 'Removed'],
            ['U+3000', 'Ideographic space', 'Japanese or Chinese text', 'Normal space'],
          ],
        },
      },
    ],
  },
  'letter-frequency': {
    steps: [
      'Paste your text.',
      'Under Count, choose Letters only, Letters and digits or Every character.',
      'Sort by count or A to Z, and tick Compare with typical English.',
      'Save the figures with the CSV button.',
    ],
    faq: [
      { q: 'What does the index of coincidence tell me?', a: 'It is the chance that two random letters from the text are the same. English is close to 0.066, while evenly random letters give about 0.038.' },
      { q: 'Can I count letters in a Hindi text?', a: 'Yes, choose Every character to include matras and the halant. With Letters only, vowel signs are left out, because Unicode treats them as marks and not as letters.' },
    ],
    more: [
      {
        h: 'Letter frequency in English',
        p: [
          'Average share of each letter in long English texts, as used for the comparison here. The rarest are z, q, j and x with 0.15% or less each.',
        ],
        table: {
          head: ['Letter', 'Share', 'Letter', 'Share'],
          rows: [
            ['E', '12.7%', 'S', '6.33%'],
            ['T', '9.06%', 'H', '6.09%'],
            ['A', '8.17%', 'R', '5.99%'],
            ['O', '7.51%', 'D', '4.25%'],
            ['I', '6.97%', 'L', '4.03%'],
            ['N', '6.75%', 'C', '2.78%'],
          ],
        },
      },
      {
        h: 'Using it on a substitution cipher',
        p: [
          'Take the most frequent letter of the secret text and try E in its place, then T for the second. If the distance between the two alphabets is the same for both, it is a simple shift and all other letters follow. Below 100 letters the counts jump around too much: a 9-word pangram has O in front, not E.',
        ],
      },
    ],
  },
  'palindrome-checker': {
    steps: [
      'Type a word or phrase, or a list with one per line.',
      'Keep Ignore spaces, punctuation and capitals ticked for sentences.',
      'Tick Treat all lines as one text for a poem over several lines.',
      'Read the Detail column to see the first pair that does not match.',
    ],
    faq: [
      { q: 'Do spaces and punctuation count?', a: 'For phrases they are normally ignored, so "Never odd or even" counts. Turn the option off to require an exact match of every character.' },
      { q: 'Does it work for Hindi words with matras?', a: 'Yes. A letter and its matra are compared as one unit. जलज, नवीन and डालडा read the same both ways. काटक does not, because का at the start and क at the end are different.' },
      { q: 'What is the longest palindrome inside a text?', a: 'The last column shows it. For a line that fails as a whole, it finds the longest stretch that reads the same both ways, such as “eve” in “Never odd and even”.' },
    ],
    more: [
      {
        h: 'Palindrome examples to test',
        p: [
          'The checker compares the first letter with the last, the second with the second last, and so on to the middle.',
        ],
        table: {
          head: ['Text', 'Letters or digits', 'Note'],
          rows: [
            ['level', '5', 'Single word'],
            ['racecar', '7', 'Single word'],
            ['Malayalam', '9', 'Name of a language'],
            ['Step on no pets', '12', 'Sentence'],
            ['Was it a car or a cat I saw?', '19', 'Question'],
            ['A man, a plan, a canal: Panama', '21', 'Best known one'],
            ['02/02/2020', '8', 'Date'],
            ['कनक, सरस, नयन', '3 each', 'Hindi words without matras'],
          ],
        },
      },
    ],
  },
  'passive-voice-checker': {
    steps: [
      'Paste your text.',
      'Look at the marked phrases and the Share of sentences.',
      'Read the Hint for each phrase. A phrase with “by” already names who did it.',
      'Rewrite the ones that hide something the reader needs to know.',
    ],
    faq: [
      { q: 'Is passive voice wrong?', a: 'No. It is correct and useful when the doer is unknown or does not matter, as in "The road was closed". Active voice is usually shorter and clearer when you know who did it.' },
      { q: 'Can I use this to practise active and passive voice for exams?', a: 'Yes, to check whether a sentence is passive. It does not change sentences for you, and exam answers must also keep the tense, so “was written” becomes “wrote” and not “writes”.' },
    ],
    more: [
      {
        h: 'Passive to active voice examples',
        p: [
          'Find the doer, put it first and use the plain verb. If nobody is named, add the missing person or office.',
        ],
        table: {
          head: ['Passive', 'Active'],
          rows: [
            ['The report was written by the finance team.', 'The finance team wrote the report.'],
            ['Your order has been shipped.', 'We have shipped your order.'],
            ['The budget was not approved.', 'The board did not approve the budget.'],
            ['The bill must be paid by Friday.', 'Please pay the bill by Friday.'],
            ['The files were quickly deleted.', 'Ravi quickly deleted the files.'],
          ],
        },
      },
      {
        h: 'Matches that are not passive',
        p: [
          '“He is interested in music” and “I was tired” are marked, although they describe a state and nobody did anything to anyone. “By Friday” is also read as a doer. Skip such matches. Newspapers and lab reports use the passive on purpose, so a share above 10% is not a mistake there.',
        ],
      },
    ],
  },
  'readability-checker': {
    steps: [
      'Paste at least 100 words, or open a text file.',
      'Choose your Target reader and the length above which A sentence is long.',
      'Read the Average grade level and the marked long sentences.',
      'Shorten those, replace the Long words to reconsider and check again.',
    ],
    faq: [
      { q: 'What score should I aim for?', a: 'For a general audience, a Flesch reading ease of 60 or more, or about grade 8, is a common goal. Specialist texts can be higher if the readers know the terms.' },
      { q: 'Can I check a Hindi text?', a: 'No. The formulas count English syllables and were tested on English readers. For Hindi, look at the sentence length with the Hindi Word Counter instead.' },
    ],
    more: [
      {
        h: 'Flesch reading ease score chart',
        p: [
          'Score = 206.835 - 1.015 × words per sentence - 84.6 × syllables per word. One extra syllable per word costs as many points as 83 extra words per sentence, so replace long words first.',
        ],
        table: {
          head: ['Score', 'Level', 'Example'],
          rows: [
            ['90 to 100', 'Very easy', 'Children’s stories'],
            ['70 to 89', 'Easy', 'Everyday letters'],
            ['60 to 69', 'Plain English', 'Most news and web pages'],
            ['50 to 59', 'Fairly difficult', 'Magazines for a trade'],
            ['30 to 49', 'Difficult', 'College textbooks'],
            ['Below 30', 'Very difficult', 'Laws, research papers'],
          ],
        },
      },
      {
        h: 'One notice, two versions',
        p: [
          '“The applicant is required to furnish documentary evidence of residence prior to the commencement of the verification process” scores 10. “Please bring proof of your address. We need it before we can check your form” says the same and scores 103.',
        ],
      },
    ],
  },
  'sentence-splitter': {
    steps: [
      'Paste your text.',
      'Choose New line or Blank line under Between sentences.',
      'Tick Number them or Show the word count if you need it, and Keep paragraph gaps for longer texts.',
      'Copy the list or download sentences.txt.',
    ],
    faq: [
      { q: 'Which languages work?', a: 'Any language that ends sentences with . ! ? or the Hindi danda (।), as well as Chinese and Japanese full stops. The list of abbreviations is English.' },
      { q: 'Why were two sentences left on one line?', a: 'The first one probably ends with an abbreviation, such as “at 5 p.m.” or “etc.”. The tool keeps such places together, since a wrong cut after Dr. would be worse. Break that line by hand.' },
    ],
    more: [
      {
        h: 'Example with Dr., Rs. and a.m.',
        p: [
          'The input was one paragraph: “Dr. Mehta arrived at 9.30 a.m. on Monday. She said, "Is everyone ready?" The meeting cost Rs. 1.5 lakh. What happened next?” Six full stops in it do not end a sentence. With numbers and word counts switched on, the output is:',
        ],
        table: {
          head: ['No.', 'Sentence', 'Words'],
          rows: [
            ['1', 'Dr. Mehta arrived at 9.30 a.m. on Monday.', '10'],
            ['2', 'She said, "Is everyone ready?"', '5'],
            ['3', 'The meeting cost Rs. 1.5 lakh.', '7'],
            ['4', 'What happened next?', '3'],
          ],
        },
      },
    ],
  },
  'syllable-counter': {
    steps: [
      'Type or paste your text, one verse line per line.',
      'Read the total and the count for each line in the table.',
      'Look at By word to see how each word was counted.',
      'Write three lines to get a check against the 5-7-5 haiku pattern.',
    ],
    faq: [
      { q: 'Why is a word counted differently from how I say it?', a: 'Accents differ, and words such as "fire", "every" and "family" are said with different numbers of syllables. Trust your own pronunciation for poetry.' },
      { q: 'Does it count syllables in Hindi?', a: 'No, it works with English spelling. In Hindi each written letter with its vowel sign is close to one syllable, so the letter count of the Hindi Word Counter gives a rough idea.' },
    ],
    more: [
      {
        h: 'Syllable count of common words',
        p: [
          'Clap once for each beat when you say the word slowly. Your jaw drops once per syllable, so a hand under the chin works too.',
        ],
        table: {
          head: ['Word', 'Syllables', 'Word', 'Syllables'],
          rows: [
            ['strength', '1', 'chocolate', '3'],
            ['orange', '2', 'different', '3'],
            ['water', '2', 'education', '4'],
            ['people', '2', 'comfortable', '4'],
            ['beautiful', '3', 'university', '5'],
            ['India', '3', 'refrigerator', '5'],
            ['banana', '3', 'responsibility', '6'],
          ],
        },
      },
      {
        h: 'A haiku counted line by line',
        p: [
          '“An old silent pond” has 5 syllables, “A frog jumps into the pond” has 7 and “Splash, silence again” has 5. If a line is one too long, look for a short word such as the or and that you can drop before you touch the picture itself.',
        ],
      },
    ],
  },
  'text-statistics-compare': {
    steps: [
      'Paste the first version in Text A and the second in Text B.',
      'Read Word-use similarity and Shared vocabulary.',
      'Go through the table with the difference and the change in per cent.',
      'Check the top words that appear in only one text, and save the figures as CSV.',
    ],
    faq: [
      { q: 'Can this detect plagiarism?', a: 'No. Two texts on one topic can share many words without copying, and a paraphrase can share few. Use it to compare style and length only.' },
      { q: 'What does the word-use similarity mean?', a: '100% means that both texts use the same words in the same proportions, in any order. 0% means they share no word at all. Common words such as the, is and of raise the figure even for unrelated texts.' },
    ],
    more: [
      {
        h: 'Plain and heavy style compared',
        p: [
          'The two sample texts on the page describe the same budget app. Text B has fewer words, yet it is longer and far harder to read, which shows why a word count alone tells you little about an edit.',
        ],
        table: {
          head: ['Measure', 'Text A', 'Text B', 'Change'],
          rows: [
            ['Words', '28', '18', '-36%'],
            ['Characters', '140', '188', '+34%'],
            ['Words per sentence', '9.3', '18', '+93%'],
            ['Letters per word', '3.89', '9.33', '+140%'],
            ['Flesch reading ease', '97.7', '-102.8', 'Much harder'],
          ],
        },
      },
      {
        h: 'Figures that matter after editing',
        p: [
          'If you cut a text, words should fall while unique words stay nearly the same. When both fall together, you have probably removed content and not only padding. A rise in words per sentence often means that two short sentences were joined with “and”.',
        ],
      },
    ],
  },
  'vowel-counter': {
    steps: [
      'Type or paste your text.',
      'Tick Count Y as a vowel if you want it included.',
      'Read Vowels, Consonants and the Vowel share.',
      'See the bars for A, E, I, O and U and the vowels highlighted in the text.',
    ],
    faq: [
      { q: 'Is Y a vowel?', a: 'It depends on the word. Y sounds like a vowel in "happy" and like a consonant in "yes". The tool cannot hear the difference, so you decide with the checkbox.' },
      { q: 'Which words contain all five vowels?', a: 'Education has each of a, e, i, o and u once. So does facetious, where they even appear in alphabetical order.' },
    ],
    more: [
      {
        h: 'Vowels and consonants in example words',
        p: [
          'In long English texts about 38% of the letters are vowels when Y is left out. The test sentence “The quick brown fox jumps over the lazy dog” has only 11 vowels in 35 letters, or 31.4%, since it has to fit in every consonant.',
        ],
        table: {
          head: ['Word', 'Letters', 'Vowels', 'Consonants'],
          rows: [
            ['education', '9', '5', '4'],
            ['beautiful', '9', '5', '4'],
            ['communication', '13', '6', '7'],
            ['umbrella', '8', '3', '5'],
            ['mississippi', '11', '4', '7'],
            ['queue', '5', '4', '1'],
            ['India', '5', '3', '2'],
            ['strength', '8', '1', '7'],
            ['rhythm', '6', '0', '6'],
          ],
        },
      },
    ],
  },
  'braille-translator': {
    title: 'Braille Translator: Text to Braille and Back',
    steps: [
      'Choose Text → Braille or Braille → text under Direction.',
      'Type your text, or paste Unicode Braille such as ⠓⠑⠇⠇⠕.',
      'Read the large preview below the result.',
      'Copy the dots or download them as a text file.',
    ],
    faq: [
      { q: 'Can I use this for printed signs?', a: 'Use it as a starting point only. Public signs normally need contracted (grade 2) Braille and exact dot sizes, so ask a qualified Braille transcriber to check the text before production.' },
      { q: 'Can it write Hindi or Tamil Braille?', a: 'No, only English letters are translated. Indian languages use Bharati Braille, in which the same dots stand for the sounds of each script.' },
    ],
    more: [
      {
        h: 'Braille alphabet and numbers',
        p: [
          'Letters a to j also stand for the digits 1 to 0. The number sign ⠼ in front tells the reader which is meant. So ⠃ is b, but ⠼⠃ is 2.',
        ],
        table: {
          head: ['Letters', 'Braille', 'With number sign'],
          rows: [
            ['a b c d e', '⠁ ⠃ ⠉ ⠙ ⠑', '1 2 3 4 5'],
            ['f g h i j', '⠋ ⠛ ⠓ ⠊ ⠚', '6 7 8 9 0'],
            ['k l m n o', '⠅ ⠇ ⠍ ⠝ ⠕', ''],
            ['p q r s t', '⠏ ⠟ ⠗ ⠎ ⠞', ''],
            ['u v w x y z', '⠥ ⠧ ⠺ ⠭ ⠽ ⠵', ''],
          ],
        },
      },
      {
        h: 'Words for labels at home',
        p: [
          'Medicine box: ⠠⠍⠕⠗⠝⠊⠝⠛ for Morning and ⠠⠝⠊⠛⠓⠞ for Night. Door: ⠠⠏⠥⠇⠇ for Pull. Room 204 is written ⠠⠗⠕⠕⠍ ⠼⠃⠚⠙. The sign ⠠ marks a capital letter, and on private labels you can leave it out. A slate is pressed from right to left, in mirror image.',
        ],
      },
    ],
  },
  'pdf-remove-metadata': {
    steps: [
      'Drop one or more PDFs on the tool.',
      'Leave the boxes for JavaScript and for thumbnails and private data ticked.',
      'Tick Remove embedded attachments or Remove comments and annotations if those should go too.',
      'Press Remove metadata, check the table of what was found and download the clean files.',
    ],
  },
  'pdf-size-analyzer': {
    steps: [
      'Drop a PDF to see what makes it large.',
      'Read the coloured bar for the share of images, fonts and page content.',
      'Look through the 25 largest objects and the image data per page to find the heavy page.',
      'Follow the tips, for example with Compress PDF, and check the new file here again.',
    ],
  },
  'pdf-structure': {
    steps: [
      'Drop the PDF that was refused somewhere.',
      'Compare version, page sizes and encryption with what the portal or printer asks for.',
      'Check fonts, tags, form fields and JavaScript in the lists below.',
      'Fix the point that differs with the matching PDF tool and inspect the file once more.',
    ],
  },
  'pdf-version': {
    steps: [
      'Drop one or several PDFs to check their version.',
      'Read the version of each file and where it is declared.',
      'Look at the features in use and at the PDF/A level, if the file claims one.',
    ],
  },
  'pdf-crop': {
    steps: [
      'Drop a PDF to crop.',
      'Choose Remove white space automatically or Trim fixed margins.',
      'Set Keep a border of, or type the millimetres for Top, Right, Bottom and Left.',
      'Enter Pages if only some should change, then press Crop PDF.',
    ],
  },
  'pdf-margins': {
    steps: [
      'Drop a PDF to add margins.',
      'Keep Same margin on all sides, or untick it and fill in each side in mm.',
      'Tick Mirror left/right for a bound book, or Keep the original page size to stay on A4.',
      'Press Add margins and download the new file.',
    ],
  },
  'pdf-n-up': {
    steps: [
      'Drop a PDF to put several pages on each sheet.',
      'Choose 2, 4, 6, 9 or 16 Pages per sheet and the Sheet size.',
      'Set the Page order, Sheet margin and Gap between pages.',
      'Press Create N-up PDF and print the result at 100%.',
    ],
  },
  'pdf-resize': {
    steps: [
      'Drop a PDF to change its page size.',
      'Pick the New page size, or Custom size to type millimetres.',
      'Choose the Orientation and whether Content is scaled to fit, only shrunk or left as it is.',
      'Press Resize pages.',
    ],
  },
  'pdf-delete-pages': {
    steps: [
      'Drop your PDF to see all pages.',
      'Click the pages to remove, or type them, for example 2-4, 9, last.',
      'Check how many pages stay. Clear marks starts over.',
      'Press Delete marked pages.',
    ],
  },
  'pdf-duplicate': {
    steps: [
      'Drop your PDF and click the pages you want to repeat.',
      'Enter Copies of each selected page.',
      'Choose After each page or At the end and press Duplicate selected.',
      'Drag pages if the order needs a change, then press Save PDF.',
    ],
  },
  'pdf-extract': {
    steps: [
      'Drop your PDF.',
      'Type the pages, for example 1-3, 7, 10-last, or click the thumbnails.',
      'Choose One PDF or One PDF per page.',
      'Press Extract pages.',
    ],
  },
  'pdf-extract-odd-even': {
    steps: [
      'Drop the PDF you want to print or clean up.',
      'Choose Odd pages, Even pages or Both (two files).',
      'Check the highlighted thumbnails.',
      'Press Extract pages.',
    ],
  },
  'pdf-reorder': {
    steps: [
      'Drop your PDF to see the pages as thumbnails.',
      'Drag a page, or select several and drag them together.',
      'Use Move to start, Move to end or Reverse for bigger changes. Reset brings back the old order.',
      'Press Save reordered PDF.',
    ],
  },
  'pdf-reverse': {
    steps: [
      'Drop the PDF with the pages in the wrong order.',
      'Choose Whole document or Only a range and type the range, such as 3-8.',
      'Look at the preview of the new order.',
      'Press Save reversed PDF.',
    ],
  },
  'pdf-rotate': {
    steps: [
      'Drop your PDF.',
      'Select the pages that lie on their side, or press Select landscape.',
      'Press Left, Right or 180° until they stand upright.',
      'Press Save rotated PDF.',
    ],
  },
  'pdf-compress': {
    steps: [
      'Drop one or more PDFs.',
      'Choose Lossless, Balanced or Strong as the Compression level.',
      'For photos and scans, set the Image resolution and JPEG quality.',
      'Press Compress PDF and compare Before and After. Try the next level if the file is still too large.',
    ],
  },
  'pdf-merge': {
    steps: [
      'Drop your PDF files on the tool.',
      'Drag them into order, or press A→Z to sort by name.',
      'Type the pages to take from a file, for example 1-3, 7, or leave the field empty for all.',
      'Enter a file name and press Merge PDF.',
    ],
  },
  'pdf-split-by-size': {
    steps: [
      'Drop the large PDF.',
      'Type the Maximum size per file and choose MB or KB.',
      'Press Split by size.',
      'Check in the list which pages are in each part, then download them.',
    ],
  },
  'pdf-to-jpg': {
    steps: [
      'Drop your PDF and click the pages you do not need to leave them out.',
      'Choose the DPI: 150 for sharing, 300 for printing.',
      'Lower the Quality if the pictures must be small.',
      'Press Convert to JPG and download one picture or the ZIP.',
    ],
  },
  'pdf-to-png': {
    steps: [
      'Drop your PDF and choose the pages.',
      'Pick a DPI from 72 to 600, or Custom to type your own.',
      'Turn on the transparent background if the white page should disappear.',
      'Press Convert to PNG and save the pictures.',
    ],
  },
  'pdf-to-webp': {
    steps: [
      'Drop the brochure, menu or price list.',
      'Choose the pages and 96 or 150 DPI for a website.',
      'Set the Quality and compare the size shown under each picture.',
      'Press Convert to WebP and download the files.',
    ],
  },
  'pdf-change-password': {
    steps: [
      'Drop the protected PDF and enter its current password.',
      'Type the New password and repeat it.',
      'Press Change password.',
      'Copy the permissions password if one is shown, then test the new file before you delete the old one.',
    ],
  },
  'pdf-restrict': {
    steps: [
      'Drop the PDF to restrict.',
      'Choose under Printing: Allowed, Low resolution only or Not allowed.',
      'Tick what readers may still do, such as filling form fields.',
      'Type a Permissions password or leave it empty to get one, press Apply restrictions and store the password.',
    ],
  },
  'pdf-add-date': {
    steps: [
      'Drop your PDF.',
      'Pick the Date and its Format, such as 31 January 2025.',
      'Change Text before the date to Received: or similar, and choose Position and Pages.',
      'Tick Draw a stamp border if you like, then press Stamp date.',
    ],
  },
  'pdf-header-footer': {
    steps: [
      'Drop your PDF.',
      'Fill in the header and footer fields. Clear the ones you do not want.',
      'Use {page}, {total}, {date} or {title} where the text should fill itself in.',
      'Set the Font size and Distance from edge, and press Apply header & footer.',
    ],
  },
  'pdf-page-numbers': {
    steps: [
      'Drop your PDF.',
      'Choose the Format, for example Page 1 of 10, and the Position.',
      'Set First number and Start numbering on page if there is a cover.',
      'Check the preview and press Add page numbers.',
    ],
  },
  'pdf-watermark': {
    steps: [
      'Drop your PDF.',
      'Choose Text or Image / logo and type the words or press Choose image.',
      'Set Size, Opacity, Layout and Angle while you watch the preview.',
      'Pick Over content or Behind content and press Add watermark.',
    ],
  },
  'pdf-to-html': {
    steps: [
      'Drop the PDF. The text appears as Preview and as HTML code.',
      'Enter Pages if you need only part of it.',
      'Untick Include simple CSS styling to get bare HTML for a content editor.',
      'Press Copy HTML or Download .html.',
    ],
  },
  'pdf-to-text': {
    steps: [
      'Drop the PDF to get its text.',
      'Choose the Page separators, or None.',
      'Tick Join lines into paragraphs to repair broken sentences.',
      'Copy the text or download it.',
    ],
  },
  'pdf-word-counter': {
    steps: [
      'Drop the PDF to count its words.',
      'Change Reading speed (words per minute) to your own pace.',
      'Read words, characters, sentences and the reading and speaking time.',
      'Use the table for the count of each page.',
    ],
  },
  'pdf-grayscale': {
    steps: [
      'Drop a colour PDF.',
      'Choose the Resolution, 200 DPI or more for small print.',
      'Tick Pure black & white for text, or raise Contrast boost for a faint scan.',
      'Press Convert to grayscale and compare the two file sizes.',
    ],
  },
  'pdf-images': {
    steps: [
      'Drop the PDF that contains the pictures.',
      'Set Skip images smaller than, so that icons are left out.',
      'Choose Best (JPEG stays JPEG), PNG or JPG.',
      'Press Extract images and click a picture to save it, or take the ZIP.',
    ],
  },
  'pdf-screenshot': {
    steps: [
      'Drop the PDF and go to the page you need.',
      'Drag a box around the chart, table or question.',
      'Choose 150, 300 or 600 DPI and PNG or JPG.',
      'Press Download image, or Copy to paste it into a document.',
    ],
  },
  'encrypt-file': {
    steps: [
      'Drop the files you want to lock.',
      'Type a Password, or let the tool generate one, and repeat it.',
      'Press Encrypt and download the .enc files.',
      'Store the password safely and test one file with the decrypt tool before you delete the original.',
    ],
  },
  'line-break-formatter': {
    steps: [
      'Paste your caption or post.',
      'Choose under Line breaks how the text should be spaced.',
      'Pick a sign under Start each line with if you want bullets or numbers.',
      'Copy the formatted text and paste it into the app without editing the blank lines.',
    ],
  },
  'social-character-counter': {
    steps: [
      'Type or paste your post under Your text.',
      'Read under Platform limits how many characters are left for each app.',
      'Look at What people see before “more” to check your first line.',
      'For a text message, read the number of Segments.',
    ],
  },
  'camel-case': {
    steps: [
      'Type or paste names or phrases, one per line.',
      'Read the camelCase version beside them.',
      'Copy the list, or download it as a file.',
    ],
  },
  'case-converter': {
    steps: [
      'Paste your text once at the top.',
      'Find the style you need among the sixteen cards.',
      'Click the card to copy it, or press Use to put it back in the input.',
      'Untick the line option if several lines should become one name.',
    ],
  },
  'constant-case': {
    steps: [
      'Paste setting names, one per line, such as maxRetryCount.',
      'Check the names in capitals with underscores.',
      'Copy them into your .env file or code and add the values.',
    ],
  },
  'dot-case': {
    steps: [
      'Paste headings, labels or code names, one per line.',
      'Read the dotted keys in small letters.',
      'Copy them into your properties or translation file.',
    ],
  },
  'kebab-case': {
    steps: [
      'Paste component names or phrases, one per line.',
      'Read the version with small letters and hyphens.',
      'Copy it for a CSS class, a file name or a web address.',
    ],
  },
  'lowercase': {
    steps: [
      'Paste the text or the column copied from a sheet.',
      'Everything changes to small letters at once.',
      'Copy it back. The line breaks match, so each value lands in its old row.',
    ],
  },
  'path-case': {
    steps: [
      'Paste folder or page names, one per line.',
      'Read the path with slashes and count the levels.',
      'Shorten names that produced too many folders, then copy the list.',
    ],
  },
  'sentence-case': {
    steps: [
      'Paste the text that was typed in capitals.',
      'Read it with one capital per sentence.',
      'Put the capitals of names such as Delhi or Asha back by hand, then copy it.',
    ],
  },
  'snake-case': {
    steps: [
      'Paste variable names or spreadsheet headings, one per line.',
      'Read them in small letters with underscores.',
      'Copy them for your Python code, database or import file.',
    ],
  },
  'title-case': {
    steps: [
      'Type or paste titles, one per line.',
      'Choose Smart or Capitalize every word under Style.',
      'Check names such as iPhone that have their own spelling, then copy the titles.',
    ],
  },
  'uppercase': {
    steps: [
      'Type or paste your text.',
      'Read it in capital letters.',
      'Copy it into the form, or press Use output as input to work on it further.',
    ],
  },
  'bold-text-generator': {
    steps: [
      'Type the line that should stand out.',
      'Compare the eight bold styles.',
      'Click a style to copy it and paste it into your post or bio.',
    ],
  },
  'bubble-text': {
    steps: [
      'Type a word, your initials or a number.',
      'Choose between circles, black bubbles, squares and brackets.',
      'Click the style to copy it, then paste it into your profile or title.',
    ],
  },
  'cursive-text-generator': {
    steps: [
      'Type a name or a short wish.',
      'Compare the script, bold script, gothic and decorated versions.',
      'Click the one you like to copy it and paste it into your bio or caption.',
    ],
  },
  'fancy-to-plain-text': {
    steps: [
      'Paste the text under Fancy text.',
      'Leave Remove lines & glitch marks ticked, and tick The text is upside down if it is.',
      'Copy the ordinary letters from Plain text.',
    ],
  },
  'italic-text-generator': {
    steps: [
      'Type a title, a quote or a short line.',
      'Pick a slanted style. Sans italic is the closest to normal app text.',
      'Click it to copy, then paste it where you need it.',
    ],
  },
  'small-caps-text': {
    steps: [
      'Type your text in any case.',
      'Choose small caps, superscript, subscript or the decorated version.',
      'Click the style to copy it into your bio or username.',
    ],
  },
} satisfies SeoFile;
