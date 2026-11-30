import type { DayScene, SceneKind } from '../types'

/** The bundled itinerary that has bespoke route-map and scene data. */
export const ROUTE_TRIP_ID = 'uttarakhand-road-trip'

export interface RouteStop {
  id: string
  name: string
  region: string
  lat: number
  lng: number
  /** Day numbers where this stop is the base or an overnight halt. */
  days: number[]
  kind: 'start' | 'stay' | 'daytrip' | 'end'
  note: string
}

export interface RouteLeg {
  dayNumber: number
  from: string
  to: string
  distanceKm?: number
  travelTime?: string
  mode: 'drive' | 'daytrip' | 'local'
  label: string
}

export const ROUTE_STOPS: RouteStop[] = [
  {
    id: 'delhi',
    name: 'Delhi',
    region: 'Start & end',
    lat: 28.6139,
    lng: 77.209,
    days: [1, 9],
    kind: 'start',
    note: 'Early pickup from the airport or station, then north towards Kumaon.',
  },
  {
    id: 'almora',
    name: 'Almora',
    region: 'Kumaon',
    lat: 29.5892,
    lng: 79.6467,
    days: [1, 2, 3],
    kind: 'stay',
    note: 'Ridge-top town of pine and stone, based at The Mountain Paradise Resort.',
  },
  {
    id: 'kausani',
    name: 'Kausani',
    region: 'Kumaon',
    lat: 29.843,
    lng: 79.596,
    days: [2],
    kind: 'daytrip',
    note: 'Tea terraces and a wide Nanda Devi panorama, a day trip from Almora.',
  },
  {
    id: 'bhimtal',
    name: 'Bhimtal',
    region: 'Kumaon lakes',
    lat: 29.352,
    lng: 79.556,
    days: [3, 4],
    kind: 'stay',
    note: 'Lake town with an island café; Sattal and Naukuchiatal are close by.',
  },
  {
    id: 'corbett',
    name: 'Jim Corbett',
    region: 'Ramnagar',
    lat: 29.394,
    lng: 78.834,
    days: [4, 5],
    kind: 'stay',
    note: 'Sal forest and river country, with Corbett Falls and Garjiya Devi nearby.',
  },
  {
    id: 'rishikesh',
    name: 'Rishikesh',
    region: 'Ganga valley',
    lat: 30.0869,
    lng: 78.2676,
    days: [5, 6, 7],
    kind: 'stay',
    note: 'River ghats, ashrams and suspension bridges at the edge of the Himalayas.',
  },
  {
    id: 'mussoorie',
    name: 'Mussoorie',
    region: 'Garhwal hills',
    lat: 30.4599,
    lng: 78.0644,
    days: [7, 8, 9],
    kind: 'stay',
    note: 'Hill-station promenade, waterfalls and the quiet Landour lanes.',
  },
]

export const ROUTE_LEGS: RouteLeg[] = [
  {
    dayNumber: 1,
    from: 'delhi',
    to: 'almora',
    distanceKm: 360,
    travelTime: '9–10 hours',
    mode: 'drive',
    label: 'Delhi → Almora',
  },
  {
    dayNumber: 2,
    from: 'almora',
    to: 'kausani',
    distanceKm: 110,
    travelTime: 'Round trip',
    mode: 'daytrip',
    label: 'Almora ↔ Kausani',
  },
  {
    dayNumber: 3,
    from: 'almora',
    to: 'bhimtal',
    distanceKm: 65,
    travelTime: '2–2.5 hours',
    mode: 'drive',
    label: 'Almora → Bhimtal',
  },
  {
    dayNumber: 4,
    from: 'bhimtal',
    to: 'corbett',
    distanceKm: 80,
    travelTime: '2.5–3 hours',
    mode: 'drive',
    label: 'Bhimtal → Jim Corbett',
  },
  {
    dayNumber: 5,
    from: 'corbett',
    to: 'rishikesh',
    distanceKm: 190,
    travelTime: '5–6 hours',
    mode: 'drive',
    label: 'Jim Corbett → Rishikesh',
  },
  {
    dayNumber: 6,
    from: 'rishikesh',
    to: 'rishikesh',
    mode: 'local',
    label: 'Rishikesh sightseeing',
  },
  {
    dayNumber: 7,
    from: 'rishikesh',
    to: 'mussoorie',
    distanceKm: 80,
    travelTime: '2.5–3 hours',
    mode: 'drive',
    label: 'Rishikesh → Mussoorie',
  },
  {
    dayNumber: 8,
    from: 'mussoorie',
    to: 'mussoorie',
    mode: 'local',
    label: 'Mussoorie sightseeing',
  },
  {
    dayNumber: 9,
    from: 'mussoorie',
    to: 'delhi',
    distanceKm: 280,
    travelTime: '7–8 hours',
    mode: 'drive',
    label: 'Mussoorie → Delhi',
  },
]

export const SCENE_META: Record<
  SceneKind,
  { label: string; color: string; textColor: string; softColor: string }
> = {
  drive: { label: 'On the road', color: '#796b5e', textColor: '#706357', softColor: '#ede7df' },
  viewpoint: { label: 'Viewpoint', color: '#a5657f', textColor: '#91556d', softColor: '#f4e4ea' },
  temple: { label: 'Temple', color: '#a78656', textColor: '#7b633f', softColor: '#f1e9d7' },
  forest: { label: 'Forest', color: '#5f7054', textColor: '#5d6d52', softColor: '#e7ecdf' },
  lake: { label: 'Lake', color: '#55718d', textColor: '#4f6983', softColor: '#e4e9eb' },
  waterfall: { label: 'Waterfall', color: '#4e7d86', textColor: '#456e76', softColor: '#e2edee' },
  wildlife: { label: 'Wildlife', color: '#6c7155', textColor: '#64684e', softColor: '#e9e6d8' },
  river: { label: 'River', color: '#4e7d86', textColor: '#456e76', softColor: '#e2edee' },
  aarti: { label: 'Aarti', color: '#b37659', textColor: '#8a583f', softColor: '#f4e3d7' },
  ashram: { label: 'Ashram', color: '#9b7554', textColor: '#816146', softColor: '#f2e8dc' },
  bridge: { label: 'Bridge', color: '#65727a', textColor: '#5c686f', softColor: '#e4e9eb' },
  market: { label: 'Market', color: '#b66b73', textColor: '#9c4d55', softColor: '#f5e4e4' },
  cafe: { label: 'Café', color: '#95783e', textColor: '#7c6434', softColor: '#f1e9d7' },
  garden: { label: 'Garden', color: '#6f8060', textColor: '#5d6c51', softColor: '#e7ecdf' },
  adventure: { label: 'Adventure', color: '#b26b48', textColor: '#91573b', softColor: '#f4e3d7' },
  town: { label: 'Hill town', color: '#796b5e', textColor: '#706357', softColor: '#ede7df' },
}

export const DAY_SCENES: Record<number, DayScene[]> = {
  1: [
    {
      name: 'Delhi departure',
      kind: 'drive',
      note: 'An early pickup from the airport or station, with the city still waking up.',
      style: 'Soft travel layers and slip-on shoes for the car.',
      lat: 28.6139,
      lng: 77.209,
    },
    {
      name: 'Kumaon foothills',
      kind: 'viewpoint',
      note: 'The plains give way to pine ridges and river bends around Kathgodam.',
      style: 'A light knit you can shed as the afternoon warms up.',
      lat: 29.2167,
      lng: 79.5167,
    },
    {
      name: 'Almora ridge',
      kind: 'town',
      note: 'Check in at The Mountain Paradise Resort and watch the Himalaya go pink at sunset.',
      style: 'Add a warm wrap for the resort evening.',
      lat: 29.5892,
      lng: 79.6467,
    },
  ],
  2: [
    {
      name: 'Bright End Corner',
      kind: 'viewpoint',
      note: "Almora's sunrise viewpoint over the ridge and the Nanda Devi range.",
      style: 'Layers you can peel off as the sun climbs.',
      lat: 29.6,
      lng: 79.6667,
    },
    {
      name: 'Chitai Golu Devta Temple',
      kind: 'temple',
      note: 'Hundreds of brass bells and wish-notes tied to the temple rails.',
      style: 'Covered shoulders and a longer hem keep it temple-easy.',
      lat: 29.6167,
      lng: 79.6833,
    },
    {
      name: 'Jageshwar Dham',
      kind: 'forest',
      note: 'Ancient stone temples inside a tall deodar forest; shaded, quiet and cool.',
      style: 'Cushioned shoes for the forest path and a knit for the shade.',
      lat: 29.6333,
      lng: 79.85,
    },
    {
      name: 'Kausani & Nanda Devi view',
      kind: 'viewpoint',
      note: 'Tea terraces and a wide Nanda Devi panorama, the classic Kumaon view.',
      style: 'A photogenic midi or maxi in a soft, earthy palette.',
      lat: 29.843,
      lng: 79.596,
    },
  ],
  3: [
    {
      name: 'Bhimtal Lake & island',
      kind: 'lake',
      note: 'A small island café in the middle of the lake; boats cross all afternoon.',
      style: 'A pretty daytime look that moves from a boat to a café.',
      lat: 29.352,
      lng: 79.556,
    },
    {
      name: 'Sattal',
      kind: 'lake',
      note: 'Seven interconnected lakes ringed by oak and pine.',
      style: 'A light layer for the water breeze and grippy shoes.',
      lat: 29.3667,
      lng: 79.5333,
    },
    {
      name: 'Naukuchiatal',
      kind: 'lake',
      note: 'The deepest lake in the area, framed by wooded hills.',
      style: 'A soft colour that photographs well against the water.',
      lat: 29.3167,
      lng: 79.5833,
    },
    {
      name: 'Lakeside tea',
      kind: 'cafe',
      note: 'A slow chai by the water as the light softens.',
      style: 'Keep a cosy knit nearby for after sunset.',
      lat: 29.352,
      lng: 79.556,
    },
  ],
  4: [
    {
      name: 'Corbett Falls',
      kind: 'waterfall',
      note: 'A shaded forest waterfall, reached by a short walk.',
      style: 'Closed shoes you do not mind getting a little damp.',
      lat: 29.4333,
      lng: 78.8167,
    },
    {
      name: 'Garjiya Devi Temple',
      kind: 'temple',
      note: 'A hilltop temple on a rock in the Kosi river.',
      style: 'Modest layers and shoes that are easy to slip off.',
      lat: 29.45,
      lng: 78.9333,
    },
    {
      name: 'Corbett Museum',
      kind: 'town',
      note: "Jim Corbett's old home, now a small museum of the park's history.",
      style: 'A relaxed, put-together look for a slow afternoon.',
      lat: 29.394,
      lng: 78.834,
    },
    {
      name: 'Jungle safari (optional)',
      kind: 'wildlife',
      note: 'A jeep safari at dawn is the best chance of tigers and elephants.',
      style: 'Earthy tones, no bright white, and a warm layer for the open jeep.',
      lat: 29.53,
      lng: 78.7744,
    },
  ],
  5: [
    {
      name: 'Triveni Ghat',
      kind: 'river',
      note: 'The meeting of three rivers and the evening diya ceremony.',
      style: 'Modest, easy layers and shoes you can slip off at the ghat.',
      lat: 30.103,
      lng: 78.296,
    },
    {
      name: 'Parmarth Niketan',
      kind: 'ashram',
      note: 'A riverside ashram with a famous Ganga aarti at dusk.',
      style: 'A calm, covered silhouette for the ashram courtyard.',
      lat: 30.108,
      lng: 78.293,
    },
    {
      name: 'Ganga Aarti',
      kind: 'aarti',
      note: 'Lamps, chanting and the river lit gold after sunset.',
      style: 'A warm shawl over your layers for the cool riverside breeze.',
      lat: 30.103,
      lng: 78.296,
    },
  ],
  6: [
    {
      name: 'Lakshman Jhula',
      kind: 'bridge',
      note: 'The iconic iron suspension bridge over the Ganga.',
      style: 'A crossbody bag keeps your hands free on the bridge.',
      lat: 30.125,
      lng: 78.328,
    },
    {
      name: 'Ram Jhula',
      kind: 'bridge',
      note: 'A longer suspension bridge linking the ashrams and cafés.',
      style: 'Cushioned shoes for the walk between the two bridges.',
      lat: 30.108,
      lng: 78.31,
    },
    {
      name: 'Beatles Ashram',
      kind: 'ashram',
      note: 'Graffiti-covered ruins where the Beatles stayed in 1968.',
      style: 'A playful, photogenic layer that stands out against the murals.',
      lat: 30.12,
      lng: 78.32,
    },
    {
      name: 'Neem Karoli Baba Ashram',
      kind: 'ashram',
      note: 'A calm ashram across the river, known for its peaceful courtyard.',
      style: 'Keep it modest and simple out of respect.',
      lat: 30.09,
      lng: 78.34,
    },
    {
      name: 'Handicraft markets',
      kind: 'market',
      note: 'Beads, shawls and leather bags in the lanes near the ghats.',
      style: 'A hands-free bag and a light layer for the evening.',
      lat: 30.105,
      lng: 78.3,
    },
  ],
  7: [
    {
      name: 'Sahastradhara',
      kind: 'waterfall',
      note: 'Sulphur springs and a milky waterfall just outside Dehradun.',
      style: 'Shoes with grip and a layer you can take off in the sun.',
      lat: 30.3833,
      lng: 78.1333,
    },
    {
      name: "Robber's Cave",
      kind: 'adventure',
      note: 'A narrow river cave you wade through; expect wet feet.',
      style: 'Quick-dry trousers and a bag that can handle a splash.',
      lat: 30.3667,
      lng: 78.05,
    },
    {
      name: 'Mall Road',
      kind: 'town',
      note: "Mussoorie's promenade with valley views and old bakeries.",
      style: 'A polished layer and a scarf for the evening stroll.',
      lat: 30.4599,
      lng: 78.0644,
    },
    {
      name: 'Kulri Bazaar',
      kind: 'market',
      note: 'A tangle of shops below Mall Road, good for woollens and trinkets.',
      style: 'Comfortable shoes and a warm knit for the shaded lanes.',
      lat: 30.455,
      lng: 78.068,
    },
  ],
  8: [
    {
      name: 'Kempty Falls',
      kind: 'waterfall',
      note: 'A big cascading fall with a busy little bazaar around it.',
      style: 'Shoes with grip for wet stone, and a layer that dries fast.',
      lat: 30.4833,
      lng: 78.0333,
    },
    {
      name: 'Gun Hill',
      kind: 'viewpoint',
      note: 'The second-highest point in Mussoorie, reached by ropeway.',
      style: 'Your warmest layer — it is exposed and windy up here.',
      lat: 30.45,
      lng: 78.07,
    },
    {
      name: 'Company Garden',
      kind: 'garden',
      note: 'Terraced flower beds and a quiet bench in the sun.',
      style: 'A soft colour that photographs well among the flowers.',
      lat: 30.45,
      lng: 78.0833,
    },
    {
      name: 'Lal Tibba',
      kind: 'viewpoint',
      note: 'The highest point in Mussoorie, with a telescope view of the snow peaks.',
      style: 'A proper coat, a knit and something warm for your ears.',
      lat: 30.4667,
      lng: 78.05,
    },
    {
      name: 'Landour',
      kind: 'cafe',
      note: 'Quiet cantonment lanes, old churches and Chaar Dukan.',
      style: 'A bookish, cosy look for a slow café afternoon.',
      lat: 30.4667,
      lng: 78.0833,
    },
  ],
  9: [
    {
      name: 'Mussoorie departure',
      kind: 'drive',
      note: 'Breakfast, check-out and one last look at the valley.',
      style: 'Soft travel clothes and a warm layer for the early start.',
      lat: 30.4599,
      lng: 78.0644,
    },
    {
      name: 'Delhi arrival',
      kind: 'drive',
      note: 'A 280 km drive back to the airport or station.',
      style: 'Easy shoes and a bag you can carry all day.',
      lat: 28.6139,
      lng: 77.209,
    },
  ],
}

export function scenesForDay(dayNumber: number): DayScene[] {
  return DAY_SCENES[dayNumber] ?? []
}

export function legForDay(dayNumber: number): RouteLeg | undefined {
  return ROUTE_LEGS.find((leg) => leg.dayNumber === dayNumber)
}

export function stopForDay(dayNumber: number): RouteStop | undefined {
  return ROUTE_STOPS.find((stop) => stop.days.includes(dayNumber) && stop.kind !== 'daytrip')
}

/** Approximate scenic colour palettes used by the stylist engine. */
export const SCENE_PALETTE: Record<SceneKind, string[]> = {
  drive: ['cream', 'beige', 'navy', 'grey', 'brown'],
  viewpoint: ['cream', 'ivory', 'sage', 'rust', 'blush'],
  temple: ['ivory', 'cream', 'gold', 'maroon', 'rust', 'beige'],
  forest: ['sage', 'olive', 'green', 'brown', 'cream'],
  lake: ['blue', 'denim', 'ivory', 'white', 'sage'],
  waterfall: ['blue', 'white', 'stone', 'sage', 'grey'],
  wildlife: ['olive', 'khaki', 'brown', 'rust', 'green'],
  river: ['blue', 'white', 'ivory', 'sage', 'teal'],
  aarti: ['gold', 'rust', 'maroon', 'cream', 'orange'],
  ashram: ['ivory', 'cream', 'beige', 'sage', 'gold'],
  bridge: ['denim', 'blue', 'white', 'grey', 'red'],
  market: ['rust', 'brown', 'gold', 'magenta', 'coral'],
  cafe: ['cream', 'brown', 'camel', 'blush', 'sage'],
  garden: ['sage', 'blush', 'cream', 'lilac', 'rose'],
  adventure: ['olive', 'rust', 'navy', 'grey', 'teal'],
  town: ['camel', 'cream', 'navy', 'brown', 'grey'],
}
