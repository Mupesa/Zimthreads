import React, { useEffect, useState } from "react"
import { Link } from "@/router"
import { useStore } from "@/store/StoreContext"
import {
  getPrimaryActivePromo,
  formatPromoBadge,
  formatPromoValueLabel,
  getCountdownParts,
  formatCountdownCompact,
} from "@/lib/promos"

interface PromoDropBannerProps {
  variant?: "strip" | "hero"
  context?: "all" | "products" | "services"
}

export default function PromoDropBanner({
  variant = "hero",
  context = "all",
}: PromoDropBannerProps) {
  const { promos } = useStore()
  const [now, setNow] = useState(() => new Date())

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  const relevantPromos = promos.filter((p) => {
    if (context === "products") {
      return p.scope === "all" || (p.targetProductIds && p.targetProductIds.length > 0)
    }
    if (context === "services") {
      return p.scope === "all" || (p.targetServiceIds && p.targetServiceIds.length > 0)
    }
    return true
  })

  const promo = getPrimaryActivePromo(relevantPromos, now)
  if (!promo) return null

  const countdown = getCountdownParts(promo.endsAt, now)
  if (countdown.expired) return null

  const badgeText = formatPromoBadge(promo)
  const valueLabel = formatPromoValueLabel(promo)
  const headline =
    promo.bannerHeadline?.trim() || `${promo.title} — ${valueLabel}`
  const subtext =
    promo.bannerSubtext?.trim() ||
    (promo.scope === "all"
      ? "Storewide drop active across all streetwear & sneaker care."
      : `Targeted drop: ${promo.targetProductIds?.length || 0} items & ${promo.targetServiceIds?.length || 0} services.`)

  const targetHref =
    promo.scope === "specific" &&
    (!promo.targetProductIds || promo.targetProductIds.length === 0) &&
    promo.targetServiceIds &&
    promo.targetServiceIds.length > 0
      ? "/services"
      : "/shop"

  if (variant === "strip") {
    return (
      <div className="bg-[#0a0c0b] text-[#f5f2ec] border-b border-[#86a84e]/40 py-2 px-4">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 text-center">
          <span className="inline-flex items-center gap-1.5 bg-[#86a84e] text-[#0a0c0b] text-[10px] font-black px-2 py-0.5 uppercase tracking-wider">
            <span className="w-1.5 h-1.5 rounded-full bg-[#0a0c0b] animate-pulse" />
            {badgeText}
          </span>
          <span className="font-display font-extrabold uppercase tracking-wider text-xs sm:text-sm">
            {headline}
          </span>
          <span
            aria-label="Promo countdown"
            className="bg-[#1a1a1a] border border-white/15 px-2.5 py-0.5 font-mono tabular-nums text-[11px] text-[#86a84e]"
          >
            <span aria-live="off">
              ENDS IN {formatCountdownCompact(promo.endsAt, now)}
            </span>
          </span>
          <Link
            to={targetHref}
            className="underline underline-offset-4 text-[10px] font-bold uppercase tracking-widest text-[#86a84e] hover:text-white transition-colors"
          >
            Shop Drop →
          </Link>
        </div>
      </div>
    )
  }

  const pad = (n: number) => String(n).padStart(2, "0")

  return (
    <div className="relative overflow-hidden bg-[#0a0c0b] text-[#f5f2ec] border border-[#242b25] p-6 sm:p-8 mb-8">
      {/* Subtle 64px architectural grid */}
      <div
        className="pointer-events-none absolute inset-0 opacity-15"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(134,168,78,0.25) 1px, transparent 1px), linear-gradient(to bottom, rgba(134,168,78,0.25) 1px, transparent 1px)",
          backgroundSize: "64px 64px",
        }}
      />
      <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-2 text-[#86a84e] font-mono text-[10px] uppercase tracking-[0.25em]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#86a84e] animate-pulse" />
            LIMITED DROP // ACTIVE NOW · {badgeText}
          </div>
          <h2 className="font-display text-3xl sm:text-5xl font-extrabold uppercase leading-none tracking-tight text-white">
            {headline}
          </h2>
          <p className="text-xs sm:text-sm text-[#d1d5db]">{subtext}</p>
        </div>

        <div
          aria-label="Time remaining in promotion"
          className="grid grid-cols-4 gap-2 sm:gap-3 shrink-0"
        >
          {[
            { label: "DAYS", value: pad(countdown.days) },
            { label: "HRS", value: pad(countdown.hours) },
            { label: "MIN", value: pad(countdown.minutes) },
            { label: "SEC", value: pad(countdown.seconds) },
          ].map((block) => (
            <div
              key={block.label}
              className="bg-[#1a1a1a] border border-white/10 px-3 py-2.5 text-center min-w-[58px] sm:min-w-[68px]"
            >
              <div
                aria-live="off"
                className="font-display text-2xl sm:text-3xl font-extrabold text-[#86a84e] tabular-nums leading-none"
              >
                {block.value}
              </div>
              <div className="text-[9px] font-mono uppercase tracking-widest text-[#9ca3af] mt-1">
                {block.label}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
