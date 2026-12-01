import type { WardrobeItem, WardrobeOwnership } from '../types'

export const OWNERSHIP_LABELS: Record<WardrobeOwnership, string> = {
  owned: 'I own this',
  wishlist: 'Wishlist',
}

/**
 * Read ownership without treating a missing field as a data error. Every piece
 * saved before ownership existed was a real wardrobe piece, so it reads as
 * owned. New items are created explicitly as owned by the item form.
 */
export function ownershipOf(item: Pick<WardrobeItem, 'ownership'>): WardrobeOwnership {
  return item.ownership === 'wishlist' ? 'wishlist' : 'owned'
}

export function isOwned(item: Pick<WardrobeItem, 'ownership'>) {
  return ownershipOf(item) === 'owned'
}

export function isWishlist(item: Pick<WardrobeItem, 'ownership'>) {
  return ownershipOf(item) === 'wishlist'
}

/** Persist an explicit ownership value while keeping the rest of the piece intact. */
export function withDefaultOwnership(item: WardrobeItem): WardrobeItem {
  return { ...item, ownership: ownershipOf(item) }
}
