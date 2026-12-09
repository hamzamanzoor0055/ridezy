/**
 * Curated list of major Pakistani cities and the universities students
 * commute to. `lat` / `lng` are city-centre coordinates, used only to centre
 * the maps — exact pickup points come from the pin the driver drops.
 *
 * Every ride is filed under one (city, university) pair, so the feed can
 * match a driver with a passenger. Universities that serve two neighbouring
 * cities (e.g. Hyderabad and Jamshoro) are listed under both.
 */

export const CITIES = [
  {
    name: 'Islamabad',
    lat: 33.6844,
    lng: 73.0479,
    universities: [
      'Bahria University — E-8 Campus',
      'Bahria University — H-11 Campus',
      'NUST — H-12 Campus',
      'FAST-NUCES — H-11 Campus',
      'COMSATS University — Park Road Campus',
      'Air University — E-9 Campus',
      'IIUI — H-10 Campus',
      'NUML — H-9 Campus',
      'Quaid-i-Azam University (QAU)',
      'SZABIST — H-8 Campus',
      'Riphah International University — I-14 Campus',
      'CUST',
      'NDU — E-9',
      'Institute of Space Technology (IST)',
      'Sir Syed CASE Institute of Technology (SSCASE-IT)',
      'Shifa Tameer-e-Millat University (STMU)',
      'Pakistan Institute of Engineering and Applied Sciences (PIEAS)',
      'National University of Technology (NUTECH)',
      'Pakistan Institute of Development Economics (PIDE)',
      'Foundation University Islamabad (FUI)',
    ],
  },
  {
    name: 'Rawalpindi',
    lat: 33.5651,
    lng: 73.0169,
    universities: [
      'PMAS Arid Agriculture University (Rawalpindi)',
      'FJWU (Rawalpindi)',
      'NUST — EME College (Rawalpindi)',
      'Rawalpindi Medical University (RMU)',
      'National University of Medical Sciences (NUMS)',
      'Rawalpindi Women University (RWU)',
    ],
  },
  {
    name: 'Lahore',
    lat: 31.5204,
    lng: 74.3587,
    universities: [
      'University of the Punjab (PU)',
      'Lahore University of Management Sciences (LUMS)',
      'University of Engineering & Technology (UET) Lahore',
      'Government College University (GCU) Lahore',
      'King Edward Medical University (KEMU)',
      'FAST-NUCES Lahore',
      'COMSATS University Islamabad, Lahore Campus',
      'University of Central Punjab (UCP)',
      'Information Technology University (ITU)',
      'Forman Christian College (FCCU)',
      'University of Management and Technology (UMT)',
      'University of Lahore (UOL)',
      'Superior University',
      'Bahria University Lahore',
      'University of Health Sciences (UHS)',
      'University of Veterinary & Animal Sciences (UVAS)',
      'Kinnaird College for Women',
      'Lahore College for Women University (LCWU)',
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
    universities: [
      'NED University of Engineering and Technology',
      'University of Karachi',
      'Institute of Business Administration (IBA) Karachi',
      'FAST-NUCES Karachi',
      'DHA Suffa University',
      'SZABIST Karachi',
      'Bahria University Karachi',
      'Indus University',
      'Iqra University Karachi',
      'PAF-KIET (Karachi Institute of Economics and Technology)',
      'Sir Syed University of Engineering and Technology (SSUET)',
      'Muhammad Ali Jinnah University (MAJU)',
      'Hamdard University',
      'Dow University of Health Sciences (DUHS)',
      'Jinnah Sindh Medical University (JSMU)',
      'Aga Khan University (AKU)',
    ],
  },
  {
    name: 'Abbottabad',
    lat: 34.1688,
    lng: 73.2215,
    universities: [
      'COMSATS University Islamabad, Abbottabad Campus',
      'Ayub Medical College (AMC)',
      'Abbottabad University of Science and Technology (AUST)',
      'University of Engineering & Technology (UET) Abbottabad Campus',
    ],
  },
  {
    name: 'Bahawalpur',
    lat: 29.3959,
    lng: 71.7526,
    universities: [
      'The Islamia University of Bahawalpur (IUB)',
      'Quaid-e-Azam Medical College (QAMC)',
    ],
  },
  {
    name: 'Dera Ghazi Khan',
    lat: 30.0459,
    lng: 70.6478,
    universities: ['Dera Ghazi Khan University (DGKU)'],
  },
  {
    name: 'Faisalabad',
    lat: 31.4504,
    lng: 73.135,
    universities: [
      'University of Agriculture Faisalabad (UAF)',
      'National Textile University (NTU)',
      'Government College University Faisalabad (GCUF)',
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
    universities: ['GIFT University', 'University of the Punjab, Gujranwala Campus'],
  },
  {
    name: 'Gujrat',
    lat: 32.5742,
    lng: 74.0754,
    universities: ['University of Gujrat (UOG)'],
  },
  {
    name: 'Hyderabad',
    lat: 25.396,
    lng: 68.3773,
    universities: [
      'Isra University Hyderabad',
      'University of Sindh, Elsa Kazi Campus Hyderabad',
      'Mehran University of Engineering and Technology (MUET)',
      'Liaquat University of Medical & Health Sciences (LUMHS)',
      'University of Sindh Jamshoro',
    ],
  },
  {
    name: 'Jamshoro',
    lat: 25.405,
    lng: 68.262,
    universities: [
      'Mehran University of Engineering and Technology (MUET)',
      'University of Sindh Jamshoro',
      'Liaquat University of Medical & Health Sciences (LUMHS)',
    ],
  },
  {
    name: 'Mardan',
    lat: 34.1978,
    lng: 72.0473,
    universities: [
      'Abdul Wali Khan University Mardan (AWKUM)',
      'University of Engineering & Technology (UET) Mardan Campus',
      'Women University Mardan',
    ],
  },
  {
    name: 'Mirpur',
    lat: 33.1478,
    lng: 73.7518,
    universities: ['Mirpur University of Science and Technology (MUST)'],
  },
  {
    name: 'Multan',
    lat: 30.1575,
    lng: 71.5249,
    universities: [
      'Bahauddin Zakariya University (BZU)',
      'Nishtar Medical University',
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
    universities: [
      'University of Azad Jammu & Kashmir (UAJK)',
      'Women University Muzaffarabad',
    ],
  },
  {
    name: 'Peshawar',
    lat: 34.0151,
    lng: 71.5249,
    universities: [
      'University of Peshawar',
      'University of Engineering & Technology (UET) Peshawar',
      'Islamia College University Peshawar',
      'Khyber Medical University (KMU)',
      'Institute of Management Sciences (IMSciences)',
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
    universities: [
      'University of Balochistan',
      'BUITEMS (Balochistan University of Information Technology, Engineering and Management Sciences)',
      "Sardar Bahadur Khan Women's University (SBKWU)",
      'Bolan Medical College',
    ],
  },
  {
    name: 'Rahim Yar Khan',
    lat: 28.4212,
    lng: 70.2979,
    universities: [
      'Khawaja Fareed University of Engineering & Information Technology (KFUEIT)',
      'Sheikh Zayed Medical College (SZMC) Rahim Yar Khan',
    ],
  },
  {
    name: 'Sargodha',
    lat: 32.0836,
    lng: 72.6711,
    universities: ['University of Sargodha (UoS)'],
  },
  {
    name: 'Sialkot',
    lat: 32.4945,
    lng: 74.5229,
    universities: [
      'University of Sialkot (USKT)',
      'University of Management and Technology (UMT) Sialkot Campus',
    ],
  },
  {
    name: 'Sukkur',
    lat: 27.7052,
    lng: 68.8574,
    universities: ['Sukkur IBA University', 'Aror University Sukkur'],
  },
  {
    name: 'Taxila',
    lat: 33.7453,
    lng: 72.7837,
    universities: [
      'University of Engineering & Technology (UET) Taxila',
      'HITEC University',
      'University of Wah',
      'COMSATS University Islamabad, Wah Campus',
    ],
  },
]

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

/** Centre point [lat, lng] of a city, falling back to the default city. */
export function getCityCenter(cityName) {
  const city = getCity(cityName) ?? DEFAULT_CITY
  return [city.lat, city.lng]
}

/*
 * Approximate campus coordinates, used as the destination for the road-route
 * line (pickup pin -> campus). Approximations are fine at city zoom; entries
 * are skipped for universities whose campus location is uncertain, and those
 * fall back to the city centre so the route still draws.
 */
const UNIVERSITY_COORDS = {
  // Islamabad (exact campus coordinates)
  'Bahria University — E-8 Campus': [33.7156, 73.0289],
  'Bahria University — H-11 Campus': [33.6562, 73.0156],
  'NUST — H-12 Campus': [33.6424, 72.9916],
  'FAST-NUCES — H-11 Campus': [33.6565, 73.0153],
  'COMSATS University — Park Road Campus': [33.6518, 73.1566],
  'Air University — E-9 Campus': [33.7136, 73.0247],
  'IIUI — H-10 Campus': [33.6593, 73.0242],
  'NUML — H-9 Campus': [33.6661, 73.0505],
  'Quaid-i-Azam University (QAU)': [33.7473, 73.1369],
  'SZABIST — H-8 Campus': [33.6789, 73.0678],
  'Riphah International University — I-14 Campus': [33.6197, 72.9718],
  CUST: [33.5469, 73.1841],
  'NDU — E-9': [33.7204, 73.0309],
  'Institute of Space Technology (IST)': [33.5204, 73.1753],
  'Shifa Tameer-e-Millat University (STMU)': [33.6752, 73.0677],
  'Pakistan Institute of Engineering and Applied Sciences (PIEAS)': [33.6568, 73.2612],
  'National University of Technology (NUTECH)': [33.6214, 72.9998],
  // Rawalpindi (exact campus coordinates)
  'PMAS Arid Agriculture University (Rawalpindi)': [33.6492, 73.0815],
  'FJWU (Rawalpindi)': [33.5889, 73.0545],
  'NUST — EME College (Rawalpindi)': [33.6152, 72.9896],
  'Rawalpindi Medical University (RMU)': [33.6256, 73.0697],
  'National University of Medical Sciences (NUMS)': [33.5916, 73.0537],
  // Backward-compatible aliases for existing profiles & historical rides
  'Bahria University Islamabad': [33.7156, 73.0289],
  'National University of Sciences and Technology (NUST)': [33.6424, 72.9916],
  'COMSATS University Islamabad': [33.6518, 73.1566],
  'FAST-NUCES Islamabad': [33.6565, 73.0153],
  'Air University Islamabad': [33.7136, 73.0247],
  'International Islamic University Islamabad (IIUI)': [33.6593, 73.0242],
  'Riphah International University Islamabad': [33.6197, 72.9718],
  'Capital University of Science and Technology (CUST)': [33.5469, 73.1841],
  'National University of Modern Languages (NUML)': [33.6661, 73.0505],
  'Fatima Jinnah Women University (FJWU)': [33.5889, 73.0545],
  'Pir Mehr Ali Shah Arid Agriculture University (PMAS-AAUR)': [33.6492, 73.0815],
  // Lahore
  'University of the Punjab (PU)': [31.498, 74.3001],
  'Lahore University of Management Sciences (LUMS)': [31.4628, 74.3983],
  'University of Engineering & Technology (UET) Lahore': [31.581, 74.3237],
  'Government College University (GCU) Lahore': [31.5658, 74.3151],
  'King Edward Medical University (KEMU)': [31.5652, 74.3201],
  'FAST-NUCES Lahore': [31.4762, 74.3189],
  'COMSATS University Islamabad, Lahore Campus': [31.365, 74.1455],
  'University of Central Punjab (UCP)': [31.481, 74.2739],
  'Information Technology University (ITU)': [31.4752, 74.3166],
  'Forman Christian College (FCCU)': [31.5001, 74.3248],
  'University of Management and Technology (UMT)': [31.4905, 74.2587],
  'University of Lahore (UOL)': [31.487, 74.2552],
  'Kinnaird College for Women': [31.5442, 74.3243],
  'Lahore College for Women University (LCWU)': [31.5425, 74.3318],
  // Karachi
  'NED University of Engineering and Technology': [24.9318, 67.1148],
  'University of Karachi': [24.9418, 67.1156],
  'Institute of Business Administration (IBA) Karachi': [24.9327, 67.1227],
  'FAST-NUCES Karachi': [24.8646, 67.0698],
  'DHA Suffa University': [24.8262, 67.0741],
  'SZABIST Karachi': [24.8148, 67.0311],
  'Bahria University Karachi': [24.7897, 67.1308],
  'Sir Syed University of Engineering and Technology (SSUET)': [24.9177, 67.1184],
  'Dow University of Health Sciences (DUHS)': [24.866, 67.0303],
  'Jinnah Sindh Medical University (JSMU)': [24.8588, 67.0372],
  'Aga Khan University (AKU)': [24.8918, 67.0734],
  // Other cities
  'COMSATS University Islamabad, Abbottabad Campus': [34.1998, 73.2537],
  'Ayub Medical College (AMC)': [34.1815, 73.2431],
  'The Islamia University of Bahawalpur (IUB)': [29.3931, 71.7231],
  'Quaid-e-Azam Medical College (QAMC)': [29.3855, 71.7047],
  'University of Agriculture Faisalabad (UAF)': [31.4257, 73.1222],
  'National Textile University (NTU)': [31.4103, 73.108],
  'Government College University Faisalabad (GCUF)': [31.4265, 73.129],
  'GIFT University': [32.1482, 74.212],
  'University of Gujrat (UOG)': [32.6657, 74.0694],
  'Mehran University of Engineering and Technology (MUET)': [25.4108, 68.2574],
  'University of Sindh Jamshoro': [25.386, 68.2548],
  'Liaquat University of Medical & Health Sciences (LUMHS)': [25.388, 68.3655],
  'Abdul Wali Khan University Mardan (AWKUM)': [34.1708, 72.027],
  'Mirpur University of Science and Technology (MUST)': [33.1493, 73.756],
  'Bahauddin Zakariya University (BZU)': [30.235, 71.478],
  'Nishtar Medical University': [30.1929, 71.481],
  'University of Azad Jammu & Kashmir (UAJK)': [34.3629, 73.4755],
  'University of Peshawar': [34.0189, 71.4915],
  'University of Engineering & Technology (UET) Peshawar': [34.0059, 71.4878],
  'Institute of Management Sciences (IMSciences)': [34.004, 71.51],
  'University of Balochistan': [30.261, 66.9755],
  'BUITEMS (Balochistan University of Information Technology, Engineering and Management Sciences)': [30.2284, 66.8638],
  'Khawaja Fareed University of Engineering & Information Technology (KFUEIT)': [28.418, 70.2975],
  'University of Sargodha (UoS)': [32.0884, 72.6697],
  'Sukkur IBA University': [27.7197, 68.839],
  'University of Engineering & Technology (UET) Taxila': [33.7668, 72.7629],
  'HITEC University': [33.7481, 72.7489],
}

/** [lat, lng] for a university, falling back to its city's centre when unknown. */
export function getUniversityCoords(cityName, universityName) {
  return UNIVERSITY_COORDS[universityName] ?? getCityCenter(cityName)
}

/**
 * Returns true when a stored university string is non-empty but no longer in
 * the active campus list for its city (e.g. legacy "Bahria University Islamabad").
 */
export function isLegacyUniversity(cityName, universityName) {
  if (!cityName || !universityName) return false
  return !getUniversities(cityName).includes(universityName)
}
