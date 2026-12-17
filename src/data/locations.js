/**
 * Single source of truth for Ridezy cities, universities/campuses, their
 * exact full Google Maps search queries, and campus coordinates.
 *
 * Every ride is filed under one (city, university) pair. `city.lat / lng`
 * are city-centre coordinates used ONLY to centre an empty map view when no
 * pickup pin exists — never as a substitute for a campus location.
 */

const normalizeCampus = (entry, cityName) => {
  const item = typeof entry === 'string' ? { name: entry } : entry
  const name = item.name.trim()
  const lower = name.toLowerCase()
  const defaultQuery = /\bpakistan\b/i.test(name)
    ? name
    : lower.includes(cityName.toLowerCase())
      ? `${name}, Pakistan`
      : `${name}, ${cityName}, Pakistan`

  return {
    name,
    query: item.query ?? defaultQuery,
    coords: Array.isArray(item.coords) ? item.coords : null,
  }
}

const RAW_CITIES = [
  {
    name: 'Islamabad',
    lat: 33.6844,
    lng: 73.0479,
    campuses: [
      {
        name: 'Bahria University — E-8 Campus',
        query: 'Bahria University E-8 Campus, Islamabad, Pakistan',
        coords: [33.7156, 73.0289],
      },
      {
        name: 'Bahria University — H-11 Campus',
        query: 'Bahria University H-11 Campus, Islamabad, Pakistan',
        coords: [33.6562, 73.0156],
      },
      {
        name: 'NUST — H-12 Campus',
        query: 'NUST H-12 Campus, Islamabad, Pakistan',
        coords: [33.6424, 72.9916],
      },
      {
        name: 'FAST-NUCES — H-11 Campus',
        query: 'FAST-NUCES H-11 Campus, Islamabad, Pakistan',
        coords: [33.6565, 73.0153],
      },
      {
        name: 'COMSATS University — Park Road Campus',
        query: 'COMSATS University Islamabad, Park Road Campus, Islamabad, Pakistan',
        coords: [33.6518, 73.1566],
      },
      {
        name: 'Air University — E-9 Campus',
        query: 'Air University E-9 Campus, Islamabad, Pakistan',
        coords: [33.7136, 73.0247],
      },
      {
        name: 'IIUI — H-10 Campus',
        query: 'International Islamic University (IIUI) H-10 Campus, Islamabad, Pakistan',
        coords: [33.6593, 73.0242],
      },
      {
        name: 'NUML — H-9 Campus',
        query: 'National University of Modern Languages (NUML) H-9 Campus, Islamabad, Pakistan',
        coords: [33.6661, 73.0505],
      },
      {
        name: 'Quaid-i-Azam University (QAU)',
        query: 'Quaid-i-Azam University (QAU), Islamabad, Pakistan',
        coords: [33.7473, 73.1369],
      },
      {
        name: 'SZABIST — H-8 Campus',
        query: 'SZABIST H-8 Campus, Islamabad, Pakistan',
        coords: [33.6789, 73.0678],
      },
      {
        name: 'Riphah International University — I-14 Campus',
        query: 'Riphah International University I-14 Campus, Islamabad, Pakistan',
        coords: [33.6197, 72.9718],
      },
      {
        name: 'CUST',
        query: 'Capital University of Science and Technology (CUST), Islamabad, Pakistan',
        coords: [33.5469, 73.1841],
      },
      {
        name: 'NDU — E-9',
        query: 'National Defence University (NDU) E-9, Islamabad, Pakistan',
        coords: [33.7204, 73.0309],
      },
      {
        name: 'Institute of Space Technology (IST)',
        coords: [33.5204, 73.1753],
      },
      {
        name: 'Sir Syed CASE Institute of Technology (SSCASE-IT)',
        query: 'Sir Syed CASE Institute of Technology, Sector B-17, Islamabad, Pakistan',
        coords: [33.6815, 72.8286],
      },
      {
        name: 'Shifa Tameer-e-Millat University (STMU)',
        coords: [33.6752, 73.0677],
      },
      {
        name: 'Pakistan Institute of Engineering and Applied Sciences (PIEAS)',
        coords: [33.6568, 73.2612],
      },
      {
        name: 'National University of Technology (NUTECH)',
        coords: [33.6214, 72.9998],
      },
      {
        name: 'Pakistan Institute of Development Economics (PIDE)',
        coords: [33.7465, 73.1378],
      },
      {
        name: 'Foundation University Islamabad (FUI)',
        coords: [33.5625, 73.0819],
      },
    ],
  },
  {
    name: 'Rawalpindi',
    lat: 33.5651,
    lng: 73.0169,
    campuses: [
      {
        name: 'PMAS Arid Agriculture University (Rawalpindi)',
        query: 'Pir Mehr Ali Shah Arid Agriculture University, Rawalpindi, Pakistan',
        coords: [33.6492, 73.0815],
      },
      {
        name: 'FJWU (Rawalpindi)',
        query: 'Fatima Jinnah Women University (FJWU), Rawalpindi, Pakistan',
        coords: [33.5889, 73.0545],
      },
      {
        name: 'NUST — EME College (Rawalpindi)',
        query: 'NUST College of Electrical and Mechanical Engineering (EME), Rawalpindi, Pakistan',
        coords: [33.6152, 72.9896],
      },
      {
        name: 'Rawalpindi Medical University (RMU)',
        coords: [33.6256, 73.0697],
      },
      {
        name: 'National University of Medical Sciences (NUMS)',
        coords: [33.5916, 73.0537],
      },
      {
        name: 'Rawalpindi Women University (RWU)',
        coords: [33.6423, 73.0764],
      },
    ],
  },
  {
    name: 'Lahore',
    lat: 31.5204,
    lng: 74.3587,
    campuses: [
      { name: 'University of the Punjab (PU)', coords: [31.498, 74.3001] },
      { name: 'Lahore University of Management Sciences (LUMS)', coords: [31.4628, 74.3983] },
      { name: 'University of Engineering & Technology (UET) Lahore', coords: [31.581, 74.3237] },
      { name: 'Government College University (GCU) Lahore', coords: [31.5658, 74.3151] },
      { name: 'King Edward Medical University (KEMU)', coords: [31.5652, 74.3201] },
      { name: 'FAST-NUCES Lahore', coords: [31.4762, 74.3189] },
      { name: 'COMSATS University Islamabad, Lahore Campus', coords: [31.365, 74.1455] },
      { name: 'University of Central Punjab (UCP)', coords: [31.481, 74.2739] },
      { name: 'Information Technology University (ITU)', coords: [31.4752, 74.3166] },
      { name: 'Forman Christian College (FCCU)', coords: [31.5001, 74.3248] },
      { name: 'University of Management and Technology (UMT)', coords: [31.4905, 74.2587] },
      { name: 'University of Lahore (UOL)', coords: [31.487, 74.2552] },
      'Superior University',
      'Bahria University Lahore',
      'University of Health Sciences (UHS)',
      'University of Veterinary & Animal Sciences (UVAS)',
      { name: 'Kinnaird College for Women', coords: [31.5442, 74.3243] },
      { name: 'Lahore College for Women University (LCWU)', coords: [31.5425, 74.3318] },
      'Hajvery University',
      'University of South Asia',
      'Lahore Garrison University',
      'Riphah International University Lahore',
      'Minhaj University Lahore',
      'University of Education Lahore',
      'Pakistan Institute of Fashion and Design (PIFD)',
    ],
  },
  {
    name: 'Karachi',
    lat: 24.8607,
    lng: 67.0011,
    campuses: [
      { name: 'NED University of Engineering and Technology', coords: [24.9318, 67.1148] },
      { name: 'University of Karachi', coords: [24.9418, 67.1156] },
      { name: 'Institute of Business Administration (IBA) Karachi', coords: [24.9327, 67.1227] },
      { name: 'FAST-NUCES Karachi', coords: [24.8646, 67.0698] },
      { name: 'DHA Suffa University', coords: [24.8262, 67.0741] },
      { name: 'SZABIST Karachi', coords: [24.8148, 67.0311] },
      { name: 'Bahria University Karachi', coords: [24.7897, 67.1308] },
      'Indus University',
      'Iqra University Karachi',
      'PAF-KIET (Karachi Institute of Economics and Technology)',
      { name: 'Sir Syed University of Engineering and Technology (SSUET)', coords: [24.9177, 67.1184] },
      'Muhammad Ali Jinnah University (MAJU)',
      'Hamdard University',
      { name: 'Dow University of Health Sciences (DUHS)', coords: [24.866, 67.0303] },
      { name: 'Jinnah Sindh Medical University (JSMU)', coords: [24.8588, 67.0372] },
      { name: 'Aga Khan University (AKU)', coords: [24.8918, 67.0734] },
    ],
  },
  {
    name: 'Abbottabad',
    lat: 34.1688,
    lng: 73.2215,
    campuses: [
      { name: 'COMSATS University Islamabad, Abbottabad Campus', coords: [34.1998, 73.2537] },
      { name: 'Ayub Medical College (AMC)', coords: [34.1815, 73.2431] },
      'Abbottabad University of Science and Technology (AUST)',
      'University of Engineering & Technology (UET) Abbottabad Campus',
    ],
  },
  {
    name: 'Bahawalpur',
    lat: 29.3959,
    lng: 71.7526,
    campuses: [
      { name: 'The Islamia University of Bahawalpur (IUB)', coords: [29.3931, 71.7231] },
      { name: 'Quaid-e-Azam Medical College (QAMC)', coords: [29.3855, 71.7047] },
    ],
  },
  {
    name: 'Dera Ghazi Khan',
    lat: 30.0459,
    lng: 70.6478,
    campuses: ['Dera Ghazi Khan University (DGKU)'],
  },
  {
    name: 'Faisalabad',
    lat: 31.4504,
    lng: 73.135,
    campuses: [
      { name: 'University of Agriculture Faisalabad (UAF)', coords: [31.4257, 73.1222] },
      { name: 'National Textile University (NTU)', coords: [31.4103, 73.108] },
      { name: 'Government College University Faisalabad (GCUF)', coords: [31.4265, 73.129] },
      'The University of Faisalabad (TUF)',
      'FAST-NUCES Faisalabad',
      'COMSATS University Islamabad, Faisalabad Campus',
      'Faisalabad Medical University (FMU)',
    ],
  },
  {
    name: 'Gujranwala',
    lat: 32.1617,
    lng: 74.1883,
    campuses: [
      { name: 'GIFT University', coords: [32.1482, 74.212] },
      'University of the Punjab, Gujranwala Campus',
    ],
  },
  {
    name: 'Gujrat',
    lat: 32.5742,
    lng: 74.0754,
    campuses: [{ name: 'University of Gujrat (UOG)', coords: [32.6657, 74.0694] }],
  },
  {
    name: 'Hyderabad',
    lat: 25.396,
    lng: 68.3773,
    campuses: [
      'Isra University Hyderabad',
      'University of Sindh, Elsa Kazi Campus Hyderabad',
      { name: 'Mehran University of Engineering and Technology (MUET)', coords: [25.4108, 68.2574] },
      { name: 'Liaquat University of Medical & Health Sciences (LUMHS)', coords: [25.388, 68.3655] },
      { name: 'University of Sindh Jamshoro', coords: [25.386, 68.2548] },
    ],
  },
  {
    name: 'Jamshoro',
    lat: 25.405,
    lng: 68.262,
    campuses: [
      { name: 'Mehran University of Engineering and Technology (MUET)', coords: [25.4108, 68.2574] },
      { name: 'University of Sindh Jamshoro', coords: [25.386, 68.2548] },
      { name: 'Liaquat University of Medical & Health Sciences (LUMHS)', coords: [25.388, 68.3655] },
    ],
  },
  {
    name: 'Mardan',
    lat: 34.1978,
    lng: 72.0473,
    campuses: [
      { name: 'Abdul Wali Khan University Mardan (AWKUM)', coords: [34.1708, 72.027] },
      'University of Engineering & Technology (UET) Mardan Campus',
      'Women University Mardan',
    ],
  },
  {
    name: 'Mirpur',
    lat: 33.1478,
    lng: 73.7518,
    campuses: [{ name: 'Mirpur University of Science and Technology (MUST)', coords: [33.1493, 73.756] }],
  },
  {
    name: 'Multan',
    lat: 30.1575,
    lng: 71.5249,
    campuses: [
      { name: 'Bahauddin Zakariya University (BZU)', coords: [30.235, 71.478] },
      { name: 'Nishtar Medical University', coords: [30.1929, 71.481] },
      'Muhammad Nawaz Sharif University of Agriculture (MNSUAM)',
      'Air University Multan Campus',
      'Women University Multan',
      'NFC Institute of Engineering and Technology (NFC-IET)',
    ],
  },
  {
    name: 'Muzaffarabad',
    lat: 34.37,
    lng: 74.375,
    campuses: [
      { name: 'University of Azad Jammu & Kashmir (UAJK)', coords: [34.3629, 73.4755] },
      'Women University Muzaffarabad',
    ],
  },
  {
    name: 'Peshawar',
    lat: 34.0151,
    lng: 71.5249,
    campuses: [
      { name: 'University of Peshawar', coords: [34.0189, 71.4915] },
      { name: 'University of Engineering & Technology (UET) Peshawar', coords: [34.0059, 71.4878] },
      'Islamia College University Peshawar',
      'Khyber Medical University (KMU)',
      { name: 'Institute of Management Sciences (IMSciences)', coords: [34.004, 71.51] },
      'FAST-NUCES Peshawar',
      'CECOS University of IT and Emerging Sciences',
      'City University of Science and Information Technology (CUSIT)',
      'Sarhad University of Science and Information Technology',
      'University of Agriculture Peshawar',
      'Gandhara University',
      'Shaheed Benazir Bhutto Women University Peshawar',
    ],
  },
  {
    name: 'Quetta',
    lat: 30.1798,
    lng: 66.975,
    campuses: [
      { name: 'University of Balochistan', coords: [30.261, 66.9755] },
      {
        name: 'BUITEMS (Balochistan University of Information Technology, Engineering and Management Sciences)',
        coords: [30.2284, 66.8638],
      },
      "Sardar Bahadur Khan Women's University (SBKWU)",
      'Bolan Medical College',
    ],
  },
  {
    name: 'Rahim Yar Khan',
    lat: 28.4212,
    lng: 70.2979,
    campuses: [
      {
        name: 'Khawaja Fareed University of Engineering & Information Technology (KFUEIT)',
        coords: [28.418, 70.2975],
      },
      'Sheikh Zayed Medical College (SZMC) Rahim Yar Khan',
    ],
  },
  {
    name: 'Sargodha',
    lat: 32.0836,
    lng: 72.6711,
    campuses: [{ name: 'University of Sargodha (UoS)', coords: [32.0884, 72.6697] }],
  },
  {
    name: 'Sialkot',
    lat: 32.4945,
    lng: 74.5229,
    campuses: [
      'University of Sialkot (USKT)',
      'University of Management and Technology (UMT) Sialkot Campus',
    ],
  },
  {
    name: 'Sukkur',
    lat: 27.7052,
    lng: 68.8574,
    campuses: [{ name: 'Sukkur IBA University', coords: [27.7197, 68.839] }, 'Aror University Sukkur'],
  },
  {
    name: 'Taxila',
    lat: 33.7453,
    lng: 72.7837,
    campuses: [
      { name: 'University of Engineering & Technology (UET) Taxila', coords: [33.7668, 72.7629] },
      { name: 'HITEC University', coords: [33.7481, 72.7489] },
      'University of Wah',
      'COMSATS University Islamabad, Wah Campus',
    ],
  },
]

export const CITIES = RAW_CITIES.map((city) => {
  const campuses = city.campuses.map((entry) => normalizeCampus(entry, city.name))
  return {
    name: city.name,
    lat: city.lat,
    lng: city.lng,
    campuses,
    universities: campuses.map((c) => c.name),
  }
})

/** Maps legacy university names saved on older profiles/rides to their canonical campus entry. */
const LEGACY_CAMPUS_ALIASES = {
  'Bahria University Islamabad': 'Bahria University — E-8 Campus',
  'National University of Sciences and Technology (NUST)': 'NUST — H-12 Campus',
  'COMSATS University Islamabad': 'COMSATS University — Park Road Campus',
  'FAST-NUCES Islamabad': 'FAST-NUCES — H-11 Campus',
  'Air University Islamabad': 'Air University — E-9 Campus',
  'International Islamic University Islamabad (IIUI)': 'IIUI — H-10 Campus',
  'Riphah International University Islamabad': 'Riphah International University — I-14 Campus',
  'Capital University of Science and Technology (CUST)': 'CUST',
  'National University of Modern Languages (NUML)': 'NUML — H-9 Campus',
  'Fatima Jinnah Women University (FJWU)': 'FJWU (Rawalpindi)',
  'Pir Mehr Ali Shah Arid Agriculture University (PMAS-AAUR)': 'PMAS Arid Agriculture University (Rawalpindi)',
}

export const CITY_NAMES = CITIES.map((city) => city.name)

/** The city shown by default when a profile has no usable one yet. */
export const DEFAULT_CITY = CITIES[0]

export function getCity(name) {
  return CITIES.find((city) => city.name === name) ?? null
}

/** Universities listed under a city; empty for an unknown city. */
export function getUniversities(cityName) {
  return getCity(cityName)?.universities ?? []
}

/** Centre point [lat, lng] of a city, used only to centre empty maps (never as a campus coordinate). */
export function getCityCenter(cityName) {
  const city = getCity(cityName) ?? DEFAULT_CITY
  return [city.lat, city.lng]
}

/**
 * Resolves a campus entry `{ name, query, coords, city }` from the single
 * source of truth, checking the given city first, then all cities, then
 * legacy aliases. Returns null for unknown/custom names.
 */
export function getCampusEntry(universityName, cityName) {
  const raw = String(universityName ?? '').trim()
  if (!raw) return null
  const canonical = LEGACY_CAMPUS_ALIASES[raw] ?? raw

  const preferredCity = cityName ? getCity(cityName) : null
  if (preferredCity) {
    const match = preferredCity.campuses.find((c) => c.name === canonical || c.name === raw)
    if (match) return { ...match, city: preferredCity.name }
  }

  for (const city of CITIES) {
    const match = city.campuses.find((c) => c.name === canonical || c.name === raw)
    if (match) return { ...match, city: city.name }
  }

  return null
}

/** Exact [lat, lng] for a known university campus, or null when unmapped (no city-center dummy fallback). */
export function getUniversityCoords(cityName, universityName) {
  return getCampusEntry(universityName, cityName)?.coords ?? null
}

/**
 * Exact full searchable campus query for Google Maps (e.g.
 * "Bahria University H-11 Campus, Islamabad, Pakistan"), resolving from the
 * single source of truth or formatting custom university strings cleanly.
 */
export function getUniversityMapsQuery(universityName, cityName) {
  const raw = String(universityName ?? '').trim()
  if (!raw) return ''

  const entry = getCampusEntry(raw, cityName)
  if (entry?.query) return entry.query

  const cleanCity = String(cityName ?? '').trim()
  const lower = raw.toLowerCase()
  const hasCountry = /\bpakistan\b/i.test(raw)
  const hasCity =
    (cleanCity && lower.includes(cleanCity.toLowerCase())) ||
    CITY_NAMES.some((known) => lower.includes(known.toLowerCase()))

  if (hasCountry) return raw
  if (hasCity) return `${raw}, Pakistan`
  return `${raw}, ${cleanCity || 'Islamabad'}, Pakistan`
}

/**
 * Returns true when a stored university string is non-empty but no longer in
 * the active campus list for its city (e.g. legacy "Bahria University Islamabad").
 */
export function isLegacyUniversity(cityName, universityName) {
  if (!cityName || !universityName) return false
  return !getUniversities(cityName).includes(universityName)
}
