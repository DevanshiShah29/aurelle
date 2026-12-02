import type {
  CategoryMeta,
  SelectionCategory,
  SelectionSectionMeta,
  WardrobeCategory,
} from '../types'

export const WARDROBE_CATEGORIES: WardrobeCategory[] = [
  'Tops',
  'Sweaters & knitwear',
  'Bottoms',
  'Skirts',
  'Indian dresses',
  'Western dresses',
  'Outerwear',
  'Shoes',
  'Accessories',
]

export const CATEGORY_META: Record<WardrobeCategory, CategoryMeta> = {
  Tops: {
    key: 'Tops',
    prefix: 'T',
    singular: 'Top',
    color: '#b66b73',
    textColor: '#9c4d55',
    softColor: '#f5e4e4',
  },
  'Sweaters & knitwear': {
    key: 'Sweaters & knitwear',
    prefix: 'K',
    singular: 'Knit',
    color: '#9b7554',
    textColor: '#816146',
    softColor: '#f2e8dc',
  },
  Bottoms: {
    key: 'Bottoms',
    prefix: 'P',
    singular: 'Bottom',
    color: '#6f8060',
    textColor: '#5d6c51',
    softColor: '#e7ecdf',
  },
  Skirts: {
    key: 'Skirts',
    prefix: 'SK',
    singular: 'Skirt',
    color: '#a5657f',
    textColor: '#91556d',
    softColor: '#f4e4ea',
  },
  'Indian dresses': {
    key: 'Indian dresses',
    prefix: 'D',
    singular: 'Indian dress',
    color: '#b86b4b',
    textColor: '#8c4c32',
    softColor: '#f6e4db',
  },
  'Western dresses': {
    key: 'Western dresses',
    prefix: 'D',
    singular: 'Western dress',
    color: '#7c6985',
    textColor: '#665370',
    softColor: '#ece6f0',
  },
  Outerwear: {
    key: 'Outerwear',
    prefix: 'O',
    singular: 'Layer',
    color: '#65727a',
    textColor: '#5c686f',
    softColor: '#e4e9eb',
  },
  Shoes: {
    key: 'Shoes',
    prefix: 'SH',
    singular: 'Shoe',
    color: '#796b5e',
    textColor: '#706357',
    softColor: '#ede7df',
  },
  Accessories: {
    key: 'Accessories',
    prefix: 'A',
    singular: 'Accessory',
    color: '#95783e',
    textColor: '#7c6434',
    softColor: '#f1e9d7',
  },
}

export const SELECTION_SECTIONS: SelectionSectionMeta[] = [
  {
    key: 'tops',
    label: 'Tops',
    shortLabel: 'Tops',
    categories: ['Tops', 'Sweaters & knitwear'],
    blocks: [
      {
        key: 'tops',
        label: 'Tops',
        category: 'Tops',
      },
      {
        key: 'knitwear',
        label: 'Sweaters & knitwear',
        category: 'Sweaters & knitwear',
        note: 'Layer one over your top on cold days.',
      },
    ],
    description: 'Tops and knit layers, including sweaters',
    color: '#b66b73',
    softColor: '#f5e4e4',
  },
  {
    key: 'bottoms',
    label: 'Bottoms',
    shortLabel: 'Bottoms',
    categories: ['Bottoms'],
    blocks: [{ key: 'bottoms', label: 'Bottoms', category: 'Bottoms' }],
    description: 'Jeans, trousers and easy pants',
    color: '#6f8060',
    softColor: '#e7ecdf',
  },
  {
    key: 'skirts',
    label: 'Skirts',
    shortLabel: 'Skirts',
    categories: ['Skirts'],
    blocks: [{ key: 'skirts', label: 'Skirts', category: 'Skirts' }],
    description: 'Cute, swishy and everything in between',
    color: '#a5657f',
    softColor: '#f4e4ea',
  },
  {
    key: 'indianDresses',
    label: 'Indian dresses',
    shortLabel: 'Indian',
    categories: ['Indian dresses'],
    blocks: [{ key: 'indianDresses', label: 'Indian dresses', category: 'Indian dresses' }],
    description: 'Anarkalis, kurtas, sarees and ethnic sets',
    color: '#b86b4b',
    softColor: '#f6e4db',
  },
  {
    key: 'westernDresses',
    label: 'Western dresses',
    shortLabel: 'Western',
    categories: ['Western dresses'],
    blocks: [{ key: 'westernDresses', label: 'Western dresses', category: 'Western dresses' }],
    description: 'One-and-done dresses, jumpsuits and co-ords',
    color: '#7c6985',
    softColor: '#ece6f0',
  },
  {
    key: 'outerwear',
    label: 'Outerwear',
    shortLabel: 'Layers',
    categories: ['Outerwear'],
    blocks: [{ key: 'outerwear', label: 'Outerwear', category: 'Outerwear' }],
    description: 'Jackets, coats and warm outer layers',
    color: '#65727a',
    softColor: '#e4e9eb',
  },
  {
    key: 'shoes',
    label: 'Shoes',
    shortLabel: 'Shoes',
    categories: ['Shoes'],
    blocks: [{ key: 'shoes', label: 'Shoes', category: 'Shoes' }],
    description: 'Comfort first, always photogenic',
    color: '#796b5e',
    softColor: '#ede7df',
  },
  {
    key: 'accessories',
    label: 'Accessories',
    shortLabel: 'Extras',
    categories: ['Accessories'],
    blocks: [{ key: 'accessories', label: 'Accessories', category: 'Accessories' }],
    description: 'Bags, jewellery, scarves and finishing touches',
    color: '#95783e',
    softColor: '#f1e9d7',
  },
]

export const SELECTION_TO_WARDROBE: Record<SelectionCategory, WardrobeCategory[]> = {
  tops: ['Tops'],
  knitwear: ['Sweaters & knitwear'],
  bottoms: ['Bottoms'],
  skirts: ['Skirts'],
  indianDresses: ['Indian dresses'],
  westernDresses: ['Western dresses'],
  outerwear: ['Outerwear'],
  shoes: ['Shoes'],
  accessories: ['Accessories'],
}

export const WARDROBE_TO_SELECTION: Record<WardrobeCategory, SelectionCategory> = {
  Tops: 'tops',
  'Sweaters & knitwear': 'knitwear',
  Bottoms: 'bottoms',
  Skirts: 'skirts',
  'Indian dresses': 'indianDresses',
  'Western dresses': 'westernDresses',
  Outerwear: 'outerwear',
  Shoes: 'shoes',
  Accessories: 'accessories',
}

export const SELECTION_CATEGORY_ORDER: SelectionCategory[] = [
  'tops',
  'knitwear',
  'bottoms',
  'skirts',
  'indianDresses',
  'westernDresses',
  'outerwear',
  'shoes',
  'accessories',
]

export interface ItemColorOption {
  name: string
  hex: string
  gradient?: string
}

export const ITEM_COLORS: ItemColorOption[] = [
  // Neutrals
  { name: 'White', hex: '#f7f6f2' },
  { name: 'Off-white', hex: '#f1ede4' },
  { name: 'Ivory', hex: '#eee7d9' },
  { name: 'Cream', hex: '#e5d8c2' },
  { name: 'Pearl', hex: '#e7dfd2' },
  { name: 'Beige', hex: '#d6c4ac' },
  { name: 'Stone', hex: '#aaa092' },
  { name: 'Taupe', hex: '#9c8f80' },
  { name: 'Grey', hex: '#a3a4a1' },
  { name: 'Charcoal', hex: '#55514e' },
  { name: 'Black', hex: '#272321' },
  // Browns
  { name: 'Camel', hex: '#b98d60' },
  { name: 'Tan', hex: '#c29b70' },
  { name: 'Khaki', hex: '#a89977' },
  { name: 'Chestnut', hex: '#7a5239' },
  { name: 'Brown', hex: '#6e4b35' },
  { name: 'Chocolate', hex: '#4e3322' },
  // Reds & pinks
  { name: 'Red', hex: '#b83239' },
  { name: 'Burgundy', hex: '#763d47' },
  { name: 'Maroon', hex: '#632b34' },
  { name: 'Baby pink', hex: '#eccad2' },
  { name: 'Blush', hex: '#dca4a8' },
  { name: 'Pink', hex: '#d98299' },
  { name: 'Rose', hex: '#bd7680' },
  { name: 'Hot pink', hex: '#d45b88' },
  { name: 'Magenta', hex: '#a43f73' },
  // Oranges & yellows
  { name: 'Peach', hex: '#ebb79b' },
  { name: 'Coral', hex: '#dd8a77' },
  { name: 'Orange', hex: '#d9783f' },
  { name: 'Terracotta', hex: '#b86346' },
  { name: 'Rust', hex: '#b26b48' },
  { name: 'Butter', hex: '#e4c882' },
  { name: 'Lemon', hex: '#ead77a' },
  { name: 'Yellow', hex: '#e2bc54' },
  { name: 'Mustard', hex: '#c79d42' },
  // Greens
  { name: 'Mint', hex: '#a9c7b3' },
  { name: 'Sage', hex: '#93a284' },
  { name: 'Olive', hex: '#6c7155' },
  { name: 'Green', hex: '#4f7d55' },
  { name: 'Emerald', hex: '#2e7355' },
  { name: 'Forest green', hex: '#36593f' },
  // Blues
  { name: 'Powder blue', hex: '#bfd3e3' },
  { name: 'Light blue', hex: '#9ec0db' },
  { name: 'Sky blue', hex: '#7aa9cf' },
  { name: 'Teal', hex: '#3d8a86' },
  { name: 'Denim', hex: '#55718d' },
  { name: 'Blue', hex: '#446da3' },
  { name: 'Navy', hex: '#27364e' },
  // Purples
  { name: 'Lilac', hex: '#bbabc7' },
  { name: 'Lavender', hex: '#a794bd' },
  { name: 'Purple', hex: '#7d5a8c' },
  { name: 'Plum', hex: '#623d5d' },
  // Metallics & multi
  { name: 'Gold', hex: '#c3a250' },
  { name: 'Silver', hex: '#b8bdc0' },
  { name: 'Rose gold', hex: '#c58b7d' },
  { name: 'Bronze', hex: '#967146' },
  {
    name: 'Multicolour',
    hex: '#c9a0a8',
    gradient:
      'conic-gradient(from 210deg, #b66b73 0deg 60deg, #c3a250 60deg 120deg, #6f8060 120deg 180deg, #5d7591 180deg 240deg, #88708f 240deg 300deg, #b66b73 300deg 360deg)',
  },
]

export const STYLE_PRESETS = [
  'Feminine',
  'Casual',
  'Smart casual',
  'Classic',
  'Boho',
  'Minimal',
  'Sporty',
  'Ethnic',
  'Loungewear',
]

export const SEASON_OPTIONS = [
  'All seasons',
  'Winter',
  'Spring',
  'Summer',
  'Monsoon',
  'Autumn',
]

export const WARMTH_LABELS: Record<number, string> = {
  1: 'Featherlight',
  2: 'Light',
  3: 'Medium',
  4: 'Warm',
  5: 'Extra warm',
}

export const COMFORT_LABELS: Record<number, string> = {
  1: 'Structured',
  2: 'Fairly comfy',
  3: 'Comfortable',
  4: 'Very comfy',
  5: 'Cloud-like',
}

export const WALKING_LABELS: Record<number, string> = {
  1: 'Dressy',
  2: 'Short strolls',
  3: 'Easy walking',
  4: 'Walk-friendly',
  5: 'All-day explorer',
}

export const DEFAULT_PREFERENCES = [
  'Cute skirts & dresses',
  'Feminine, Pinterest-inspired',
  'Comfortable temple looks',
  'Layering for cold weather',
  'Practical for sightseeing',
]
