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
  'Dresses',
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
  Dresses: {
    key: 'Dresses',
    prefix: 'D',
    singular: 'Dress',
    color: '#b37659',
    textColor: '#8a583f',
    softColor: '#f4e3d7',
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
    key: 'dresses',
    label: 'Dresses',
    shortLabel: 'Dresses',
    categories: ['Dresses'],
    blocks: [{ key: 'dresses', label: 'Dresses', category: 'Dresses' }],
    description: 'One-and-done looks for the day',
    color: '#b37659',
    softColor: '#f4e3d7',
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
  dresses: ['Dresses'],
  outerwear: ['Outerwear'],
  shoes: ['Shoes'],
  accessories: ['Accessories'],
}

export const WARDROBE_TO_SELECTION: Record<WardrobeCategory, SelectionCategory> = {
  Tops: 'tops',
  'Sweaters & knitwear': 'knitwear',
  Bottoms: 'bottoms',
  Skirts: 'skirts',
  Dresses: 'dresses',
  Outerwear: 'outerwear',
  Shoes: 'shoes',
  Accessories: 'accessories',
}

export const SELECTION_CATEGORY_ORDER: SelectionCategory[] = [
  'tops',
  'knitwear',
  'bottoms',
  'skirts',
  'dresses',
  'outerwear',
  'shoes',
  'accessories',
]

export const ITEM_COLORS = [
  { name: 'Ivory', hex: '#eee7d9' },
  { name: 'Cream', hex: '#e5d8c2' },
  { name: 'Camel', hex: '#b98d60' },
  { name: 'Chestnut', hex: '#7a5239' },
  { name: 'Black', hex: '#272321' },
  { name: 'Charcoal', hex: '#55514e' },
  { name: 'Stone', hex: '#aaa092' },
  { name: 'Denim', hex: '#55718d' },
  { name: 'Navy', hex: '#27364e' },
  { name: 'Sage', hex: '#93a284' },
  { name: 'Olive', hex: '#6c7155' },
  { name: 'Blush', hex: '#dca4a8' },
  { name: 'Rose', hex: '#bd7680' },
  { name: 'Magenta', hex: '#a43f73' },
  { name: 'Burgundy', hex: '#763d47' },
  { name: 'Rust', hex: '#b26b48' },
  { name: 'Butter', hex: '#e4c882' },
  { name: 'Lilac', hex: '#bbabc7' },
  { name: 'Grey', hex: '#a3a4a1' },
  { name: 'Gold', hex: '#c3a250' },
  { name: 'Silver', hex: '#b8bdc0' },
  { name: 'Rose gold', hex: '#c58b7d' },
  { name: 'Pearl', hex: '#e7dfd2' },
  { name: 'Coral', hex: '#dd8a77' },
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
