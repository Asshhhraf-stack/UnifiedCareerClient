// Valid Malaysian states (mirrors app/schemas/unified.py MALAYSIA_STATES).
export const MALAYSIA_STATES = [
  'Johor',
  'Kedah',
  'Kelantan',
  'Melaka',
  'Negeri Sembilan',
  'Pahang',
  'Pulau Pinang',
  'Perak',
  'Perlis',
  'Sabah',
  'Sarawak',
  'Selangor',
  'Terengganu',
  'Kuala Lumpur',
  'Labuan',
  'Putrajaya',
]

export const PACKAGE_TYPES = [
  { value: 'parcel', label: 'Parcel', desc: 'Standard packages' },
  { value: 'document', label: 'Document', desc: 'Letters & documents' },
]

import citylinkLogo from './assets/couriers/citylink.png'
import jtLogo from './assets/couriers/jt.png'
import poslajuLogo from './assets/couriers/poslaju.png'

// Display metadata for each courier returned by the API.
export const COURIER_META = {
  citylink: {
    name: 'City-Link Express',
    abbr: 'CL',
    color: '#f97316',
    bg: '#fff7ed',
    logo: citylinkLogo,
  },
  jt: {
    name: 'J&T Express',
    abbr: 'JT',
    color: '#e30613',
    bg: '#fef2f2',
    logo: jtLogo,
  },
  poslaju: {
    name: 'Pos Laju',
    abbr: 'PL',
    color: '#ed1c24',
    bg: '#fef2f2',
    logo: poslajuLogo,
  },
}
