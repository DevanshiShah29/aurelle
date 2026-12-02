import { DEFAULT_PREFERENCES } from './categories'
import {
  MEDIA_SEED_VERSION,
  SEEDED_MATERIAL_IMAGES,
  SEEDED_SIGHT_IMAGES,
  SEEDED_STAYS,
} from './mediaManifest'
import { SEEDED_WARDROBE, WARDROBE_SEED_VERSION } from './seedWardrobe'
import type { AppState, Trip, TripDay } from '../types'

const DAY_DATA: Array<{
  date: string
  title: string
  destination: string
  places: string[]
  activities: string[]
  weather: { low: number; high: number; condition: string; note: string }
  note: string
  distanceKm?: number
  travelTime?: string
}> = [
  {
    date: '2026-12-05',
    title: 'Delhi to Almora',
    destination: 'Almora, Uttarakhand',
    places: [
      'Delhi airport / station',
      'Kathgodam',
      'Almora',
      'The Mountain Paradise Resort',
    ],
    activities: ['Early pickup', '360 km scenic drive', 'Kumaon Himalayan views', 'Dinner at the resort'],
    distanceKm: 360,
    travelTime: '9–10 hours',
    weather: { low: 4, high: 17, condition: 'Clear & crisp', note: 'Seasonal estimate · chilly after sunset' },
    note: 'A long drive day. Keep the first outfit soft, layered and comfortable for the car, then add a warm layer for the resort evening.',
  },
  {
    date: '2026-12-06',
    title: 'Almora and Kausani',
    destination: 'Almora & Kausani, Uttarakhand',
    places: [
      'Bright End Corner',
      'Chitai Golu Devta Temple',
      'Jageshwar Dham',
      'Kausani',
      'Nanda Devi view',
    ],
    activities: ['Temple visit', 'Deodar forest walk', 'Nanda Devi viewpoints'],
    distanceKm: 110,
    travelTime: 'Round trip',
    weather: { low: 2, high: 15, condition: 'Sunny with cold winds', note: 'Seasonal estimate · carry a warm layer' },
    note: 'A modest, comfortable outfit for two temples, with easy shoes for the Jageshwar forest path and something pretty for the Kausani viewpoint.',
  },
  {
    date: '2026-12-07',
    title: 'Almora to Bhimtal',
    destination: 'Bhimtal, Uttarakhand',
    places: ['Bhimtal Lake', 'Bhimtal Island', 'Sattal', 'Naukuchiatal'],
    activities: ['65 km drive', 'Boating', 'Lakeside tea'],
    distanceKm: 65,
    travelTime: '2–2.5 hours',
    weather: { low: 5, high: 18, condition: 'Partly sunny', note: 'Seasonal estimate · pleasant afternoons' },
    note: 'A pretty daytime look that can move from a boat to a lakeside café, with a light layer for the water breeze.',
  },
  {
    date: '2026-12-08',
    title: 'Bhimtal to Jim Corbett',
    destination: 'Jim Corbett National Park',
    places: ['Corbett Falls', 'Garjiya Devi Temple', 'Corbett Museum', 'Jim Corbett National Park'],
    activities: ['80 km drive', 'Corbett Falls visit', 'Optional jungle safari'],
    distanceKm: 80,
    travelTime: '2.5–3 hours',
    weather: { low: 8, high: 23, condition: 'Clear', note: 'Seasonal estimate · warmer in the plains' },
    note: 'Layer for a cool safari morning, then shed a layer for the warmer jungle afternoon. Closed shoes for the falls and temple.',
  },
  {
    date: '2026-12-09',
    title: 'Corbett to Rishikesh',
    destination: 'Rishikesh, Uttarakhand',
    places: ['Triveni Ghat', 'Parmarth Niketan', 'Ganga Aarti'],
    activities: ['190 km drive', 'Evening Ganga Aarti'],
    distanceKm: 190,
    travelTime: '5–6 hours',
    weather: { low: 7, high: 21, condition: 'Clear', note: 'Seasonal estimate · cool riverside breeze' },
    note: 'Travel-to-aarti day. Practical layers, a modest silhouette for the ghats and comfortable shoes.',
  },
  {
    date: '2026-12-10',
    title: 'Rishikesh sightseeing',
    destination: 'Rishikesh, Uttarakhand',
    places: [
      'Lakshman Jhula',
      'Ram Jhula',
      'Beatles Ashram',
      'Neem Karoli Baba Ashram',
      'Rishikesh handicraft markets',
    ],
    activities: ['Suspension bridges', 'Ashram visits', 'Optional rafting & cliff jumping', 'Handicraft shopping'],
    weather: { low: 7, high: 22, condition: 'Sunny', note: 'Seasonal estimate · sunny but cool shade' },
    note: 'The biggest walking day. Choose easy shoes, a crossbody bag and a modest, breathable layer for the ashrams.',
  },
  {
    date: '2026-12-11',
    title: 'Rishikesh to Mussoorie',
    destination: 'Mussoorie, Uttarakhand',
    places: ['Sahastradhara', "Robber's Cave", 'Mall Road', 'Kulri Bazaar'],
    activities: ['80 km drive', 'Dehradun stop', 'Mall Road stroll', 'Kulri Bazaar shopping'],
    distanceKm: 80,
    travelTime: '2.5–3 hours',
    weather: { low: 3, high: 16, condition: 'Clear & cold', note: 'Seasonal estimate · much colder at night' },
    note: 'Travel into the hills with a wet stop at the cave — grippy shoes and warm layers for Mall Road in the evening.',
  },
  {
    date: '2026-12-12',
    title: 'Mussoorie sightseeing',
    destination: 'Mussoorie, Uttarakhand',
    places: ['Kempty Falls', 'Gun Hill', 'Company Garden', 'Lal Tibba', 'Landour'],
    activities: ['Ropeway ride', 'Waterfall visit', 'Landour walk', 'Café stop'],
    weather: { low: 1, high: 13, condition: 'Cold & clear', note: 'Seasonal estimate · bundle up in the morning' },
    note: 'The coldest day. A proper cosy layer, warm accessories and grounded shoes for falls, ropeway queues and Landour lanes.',
  },
  {
    date: '2026-12-13',
    title: 'Mussoorie to Delhi',
    destination: 'Delhi',
    places: ['Mussoorie', 'Delhi airport / station'],
    activities: ['Breakfast & check-out', '280 km drive', 'Airport / station drop'],
    distanceKm: 280,
    travelTime: '7–8 hours',
    weather: { low: 4, high: 21, condition: 'Clear', note: 'Seasonal estimate · a mild Delhi afternoon' },
    note: 'A long travel day home. Keep everything soft and easy to layer for the changing altitude and temperature.',
  },
]

function makeDay(index: number, data: (typeof DAY_DATA)[number]): TripDay {
  return {
    id: `uttarakhand-day-${index + 1}`,
    dayNumber: index + 1,
    date: data.date,
    title: data.title,
    destination: data.destination,
    places: data.places,
    activities: data.activities,
    weather: data.weather,
    note: data.note,
    distanceKm: data.distanceKm,
    travelTime: data.travelTime,
  }
}

export const TRIP_SEED_VERSION = 3

export const INITIAL_TRIP: Trip = {
  id: 'uttarakhand-road-trip',
  name: 'Uttarakhand Road Trip',
  startDate: '2026-12-05',
  endDate: '2026-12-13',
  destination: 'Uttarakhand, India',
  description:
    'A slow winter road trip through Kumaon pine forests, quiet lakes, river towns and the Himalayan foothills.',
  days: DAY_DATA.map((data, index) => makeDay(index, data)),
  createdAt: '2026-11-26T09:00:00.000Z',
}

export function createInitialState(): AppState {
  return {
    version: 1,
    seedVersion: WARDROBE_SEED_VERSION,
    tripSeedVersion: TRIP_SEED_VERSION,
    mediaSeedVersion: MEDIA_SEED_VERSION,
    wardrobe: SEEDED_WARDROBE.map((item) => ({ ...item })),
    trips: [INITIAL_TRIP],
    activeTripId: INITIAL_TRIP.id,
    selections: {},
    looks: [],
    preferences: [...DEFAULT_PREFERENCES],
    materialImages: SEEDED_MATERIAL_IMAGES,
    sightImages: SEEDED_SIGHT_IMAGES,
    stays: SEEDED_STAYS,
  }
}
