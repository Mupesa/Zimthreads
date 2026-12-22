import type { DiscountPromo } from "../store/seedData"

export type PromoStatus = "active" | "scheduled" | "paused" | "expired"

export interface DiscountResult {
  originalPrice: number
  finalPrice: number
  discountAmount: number
  appliedPromo: DiscountPromo | null
}

export interface CountdownParts {
  days: number
  hours: number
  minutes: number
  seconds: number
  totalMs: number
  expired: boolean
}

export function getPromoStatus(
  promo: DiscountPromo,
  now: Date = new Date(),
): PromoStatus {
  const nowMs = now.getTime()
  const endsAtMs = new Date(promo.endsAt).getTime()
  if (Number.isNaN(endsAtMs) || endsAtMs <= nowMs) {
    return "expired"
  }
  if (!promo.active) {
    return "paused"
  }
  if (promo.startsAt) {
    const startsAtMs = new Date(promo.startsAt).getTime()
    if (!Number.isNaN(startsAtMs) && startsAtMs > nowMs) {
      return "scheduled"
    }
  }
  return "active"
}

export function getActivePromos(
  promos: DiscountPromo[],
  now: Date = new Date(),
): DiscountPromo[] {
  if (!Array.isArray(promos)) return []
  return promos.filter((p) => getPromoStatus(p, now) === "active")
}

export function getPrimaryActivePromo(
  promos: DiscountPromo[],
  now: Date = new Date(),
): DiscountPromo | null {
  const active = getActivePromos(promos, now)
  if (active.length === 0) return null
  return [...active].sort(
    (a, b) => new Date(a.endsAt).getTime() - new Date(b.endsAt).getTime(),
  )[0]
}

export function formatPromoBadge(promo: DiscountPromo): string {
  if (promo.badgeLabel && promo.badgeLabel.trim()) {
    return promo.badgeLabel.trim().toUpperCase()
  }
  if (promo.discountType === "percentage") {
    return `-${Math.round(promo.discountValue)}%`
  }
  return `SAVE RS ${Math.round(promo.discountValue)}`
}

export function formatPromoValueLabel(promo: DiscountPromo): string {
  if (promo.discountType === "percentage") {
    return `${promo.discountValue}% OFF`
  }
  return `Rs ${promo.discountValue.toLocaleString()} OFF`
}

export function calculateDiscountedPrice(
  basePrice: number,
  promo: DiscountPromo,
): Omit<DiscountResult, "appliedPromo"> {
  const safeBase = Math.max(0, Number(basePrice) || 0)
  if (safeBase <= 0 || !promo || promo.discountValue <= 0) {
    return { originalPrice: safeBase, finalPrice: safeBase, discountAmount: 0 }
  }

  let rawDiscount = 0
  if (promo.discountType === "percentage") {
    const pct = Math.min(95, Math.max(0, promo.discountValue))
    rawDiscount = Math.round((safeBase * pct) / 100)
  } else {
    rawDiscount = Math.round(promo.discountValue)
  }

  const discountAmount = Math.min(safeBase, Math.max(0, rawDiscount))
  const finalPrice = Math.max(0, safeBase - discountAmount)

  return {
    originalPrice: safeBase,
    finalPrice,
    discountAmount,
  }
}

export function promoAppliesToProduct(
  promo: DiscountPromo,
  productId: string,
): boolean {
  if (promo.scope === "all") return true
  return (
    Array.isArray(promo.targetProductIds) &&
    promo.targetProductIds.includes(productId)
  )
}

export function promoAppliesToService(
  promo: DiscountPromo,
  serviceId: string,
): boolean {
  if (promo.scope === "all") return true
  return (
    Array.isArray(promo.targetServiceIds) &&
    promo.targetServiceIds.includes(serviceId)
  )
}

export function getProductDiscount(
  productId: string,
  basePrice: number,
  promos: DiscountPromo[],
  now: Date = new Date(),
): DiscountResult {
  const active = getActivePromos(promos, now).filter((p) =>
    promoAppliesToProduct(p, productId),
  )
  return pickBestDiscount(basePrice, active)
}

export function getServiceDiscount(
  serviceId: string,
  priceNumeric: number,
  promos: DiscountPromo[],
  now: Date = new Date(),
): DiscountResult {
  const active = getActivePromos(promos, now).filter((p) =>
    promoAppliesToService(p, serviceId),
  )
  return pickBestDiscount(priceNumeric, active)
}

function pickBestDiscount(
  basePrice: number,
  matchingPromos: DiscountPromo[],
): DiscountResult {
  const safeBase = Math.max(0, Number(basePrice) || 0)
  if (matchingPromos.length === 0 || safeBase <= 0) {
    return {
      originalPrice: safeBase,
      finalPrice: safeBase,
      discountAmount: 0,
      appliedPromo: null,
    }
  }

  let best: DiscountResult = {
    originalPrice: safeBase,
    finalPrice: safeBase,
    discountAmount: 0,
    appliedPromo: null,
  }

  for (const promo of matchingPromos) {
    const calc = calculateDiscountedPrice(safeBase, promo)
    if (calc.discountAmount > best.discountAmount) {
      best = { ...calc, appliedPromo: promo }
    }
  }

  return best
}

export function getCountdownParts(
  endsAt: string,
  now: Date = new Date(),
): CountdownParts {
  const diff = new Date(endsAt).getTime() - now.getTime()
  if (Number.isNaN(diff) || diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, totalMs: 0, expired: true }
  }
  const totalSeconds = Math.floor(diff / 1000)
  const days = Math.floor(totalSeconds / 86400)
  const hours = Math.floor((totalSeconds % 86400) / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60
  return { days, hours, minutes, seconds, totalMs: diff, expired: false }
}

export function formatCountdownCompact(
  endsAt: string,
  now: Date = new Date(),
): string {
  const { days, hours, minutes, seconds, expired } = getCountdownParts(
    endsAt,
    now,
  )
  if (expired) return "EXPIRED"
  const pad = (n: number) => String(n).padStart(2, "0")
  if (days > 0) {
    return `${pad(days)}D : ${pad(hours)}H : ${pad(minutes)}M : ${pad(seconds)}S`
  }
  return `${pad(hours)}H : ${pad(minutes)}M : ${pad(seconds)}S`
}
