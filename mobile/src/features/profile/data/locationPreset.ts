export interface LocationPreset {
  readonly id: string;
  readonly name: string;
  readonly region: string;
  readonly latitude: number;
  readonly longitude: number;
  readonly isGps?: boolean;
}

export const DEFAULT_LOCATION_PRESETS: readonly LocationPreset[] = [
  {
    id: 'aceh_banda',
    name: 'Banda Aceh',
    region: 'Aceh',
    latitude: 5.5483,
    longitude: 95.3238,
  },
  {
    id: 'aceh_meulaboh',
    name: 'Meulaboh',
    region: 'Aceh Barat',
    latitude: 4.1449,
    longitude: 96.1265,
  },
  {
    id: 'aceh_takengon',
    name: 'Takengon',
    region: 'Aceh Tengah',
    latitude: 4.6297,
    longitude: 96.8458,
  },
  {
    id: 'aceh_langsa',
    name: 'Langsa',
    region: 'Aceh Timur',
    latitude: 4.7164,
    longitude: 97.9683,
  },
  {
    id: 'sumut_medan',
    name: 'Medan',
    region: 'Sumatera Utara',
    latitude: 3.5952,
    longitude: 98.6722,
  },
  {
    id: 'riau_pekanbaru',
    name: 'Pekanbaru',
    region: 'Riau',
    latitude: 0.5071,
    longitude: 101.4478,
  },
  {
    id: 'jambi_jambi',
    name: 'Jambi',
    region: 'Jambi',
    latitude: -1.6101,
    longitude: 103.6131,
  },
  {
    id: 'sumsel_palembang',
    name: 'Palembang',
    region: 'Sumatera Selatan',
    latitude: -2.9909,
    longitude: 104.7565,
  },
  {
    id: 'dki_jakarta',
    name: 'Jakarta Pusat',
    region: 'DKI Jakarta',
    latitude: -6.1818,
    longitude: 106.8223,
  },
  {
    id: 'jabar_bandung',
    name: 'Bandung',
    region: 'Jawa Barat',
    latitude: -6.9175,
    longitude: 107.6191,
  },
  {
    id: 'jatim_surabaya',
    name: 'Surabaya',
    region: 'Jawa Timur',
    latitude: -7.2575,
    longitude: 112.7521,
  },
  {
    id: 'bali_denpasar',
    name: 'Denpasar',
    region: 'Bali',
    latitude: -8.6705,
    longitude: 115.2126,
  },
  {
    id: 'kalbar_pontianak',
    name: 'Pontianak',
    region: 'Kalimantan Barat',
    latitude: -0.0263,
    longitude: 109.3425,
  },
  {
    id: 'kalteng_palangkaraya',
    name: 'Palangkaraya',
    region: 'Kalimantan Tengah',
    latitude: -2.2161,
    longitude: 113.9135,
  },
  {
    id: 'kalsel_banjarmasin',
    name: 'Banjarmasin',
    region: 'Kalimantan Selatan',
    latitude: -3.3194,
    longitude: 114.5908,
  },
  {
    id: 'kaltim_samarinda',
    name: 'Samarinda',
    region: 'Kalimantan Timur',
    latitude: -0.5022,
    longitude: 117.1536,
  },
  {
    id: 'sulsel_makassar',
    name: 'Makassar',
    region: 'Sulawesi Selatan',
    latitude: -5.1477,
    longitude: 119.4327,
  },
  {
    id: 'sulut_manado',
    name: 'Manado',
    region: 'Sulawesi Utara',
    latitude: 1.4748,
    longitude: 124.8421,
  },
  {
    id: 'ntt_kupang',
    name: 'Kupang',
    region: 'Nusa Tenggara Timur',
    latitude: -10.1772,
    longitude: 123.607,
  },
  {
    id: 'maluku_ambon',
    name: 'Ambon',
    region: 'Maluku',
    latitude: -3.6954,
    longitude: 128.1814,
  },
  {
    id: 'papua_jayapura',
    name: 'Jayapura',
    region: 'Papua',
    latitude: -2.5916,
    longitude: 140.669,
  },
];

export function formatLocationDisplayName(loc: LocationPreset): string {
  return `${loc.name}, ${loc.region}`;
}

export function findPresetById(id: string): LocationPreset | undefined {
  return DEFAULT_LOCATION_PRESETS.find((p) => p.id === id);
}
