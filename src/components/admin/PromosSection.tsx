import React, { useState, useEffect, useMemo } from "react"
import { useStore } from "@/store/StoreContext"
import { DiscountPromo } from "@/store/seedData"
import {
  getPromoStatus,
  PromoStatus,
  formatPromoBadge,
  formatPromoValueLabel,
  calculateDiscountedPrice,
  formatCountdownCompact,
  promoAppliesToProduct,
  promoAppliesToService,
} from "@/lib/promos"
import {
  SparklesIcon,
  PlusIcon,
  TrashIcon,
  SearchIcon,
  CloseIcon,
  CheckIcon,
  MailIcon,
} from "@/components/Icons"

function toLocalDatetimeInputValue(iso?: string): string {
  if (!iso) return ""
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ""
  const offsetMs = d.getTimezoneOffset() * 60000
  return new Date(d.getTime() - offsetMs).toISOString().slice(0, 16)
}

function fromLocalDatetimeInputValue(val: string): string {
  if (!val) return ""
  const d = new Date(val)
  if (Number.isNaN(d.getTime())) return ""
  return d.toISOString()
}

export default function PromosSection() {
  const {
    promos,
    products,
    services,
    customers,
    subscribers,
    isHydrating,
    addPromo,
    updatePromo,
    deletePromo,
    togglePromoActive,
    showToast,
  } = useStore()

  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  const [statusFilter, setStatusFilter] = useState<"all" | PromoStatus>("all")
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingPromoId, setEditingPromoId] = useState<string | null>(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)

  // Send Promo Email Modal State
  const [emailPromo, setEmailPromo] = useState<DiscountPromo | null>(null)
  const [recipientMode, setRecipientMode] = useState<
    "custom" | "all_customers" | "vip_customers" | "subscribers"
  >("custom")
  const [customEmails, setCustomEmails] = useState("")
  const [emailSubject, setEmailSubject] = useState("")
  const [emailHeadline, setEmailHeadline] = useState("")
  const [emailIntro, setEmailIntro] = useState("")
  const [emailPreviewHtml, setEmailPreviewHtml] = useState<string | null>(null)
  const [isPreviewLoading, setIsPreviewLoading] = useState(false)
  const [isSendingEmail, setIsSendingEmail] = useState(false)
  const [emailError, setEmailError] = useState<string | null>(null)

  // Modal Form State
  const [title, setTitle] = useState("")
  const [badgeLabel, setBadgeLabel] = useState("")
  const [bannerHeadline, setBannerHeadline] = useState("")
  const [bannerSubtext, setBannerSubtext] = useState("")
  const [discountType, setDiscountType] = useState<"percentage" | "fixed">(
    "percentage",
  )
  const [discountValue, setDiscountValue] = useState("20")
  const [startsAt, setStartsAt] = useState("")
  const [endsAt, setEndsAt] = useState("")
  const [active, setActive] = useState(true)
  const [scope, setScope] = useState<"all" | "specific">("all")
  const [targetProductIds, setTargetProductIds] = useState<string[]>([])
  const [targetServiceIds, setTargetServiceIds] = useState<string[]>([])
  const [pickerTab, setPickerTab] = useState<"products" | "services">(
    "products",
  )
  const [pickerSearch, setPickerSearch] = useState("")
  const [formErrors, setFormErrors] = useState<Record<string, string>>({})

  const activeProducts = useMemo(
    () => products.filter((p) => !p.hidden),
    [products],
  )
  const activeServices = useMemo(
    () => services.filter((s) => s.active !== false),
    [services],
  )

  const kpis = useMemo(() => {
    let activeCount = 0
    let scheduledCount = 0
    let nextExpiryIso: string | null = null
    const coveredProducts = new Set<string>()
    const coveredServices = new Set<string>()
    let coversAll = false

    for (const p of promos) {
      const st = getPromoStatus(p, now)
      if (st === "active") {
        activeCount++
        if (
          !nextExpiryIso ||
          new Date(p.endsAt).getTime() < new Date(nextExpiryIso).getTime()
        ) {
          nextExpiryIso = p.endsAt
        }
        if (p.scope === "all") {
          coversAll = true
        } else {
          p.targetProductIds?.forEach((id) => coveredProducts.add(id))
          p.targetServiceIds?.forEach((id) => coveredServices.add(id))
        }
      } else if (st === "scheduled") {
        scheduledCount++
      }
    }

    const coveredSummary = coversAll
      ? "All Catalog"
      : `${coveredProducts.size}P · ${coveredServices.size}S`

    return {
      activeCount,
      scheduledCount,
      coveredSummary,
      nextExpiryIso,
    }
  }, [promos, now])

  const filteredPromos = useMemo(() => {
    return promos.filter((p) => {
      if (statusFilter === "all") return true
      return getPromoStatus(p, now) === statusFilter
    })
  }, [promos, statusFilter, now])

  const openSendEmailModal = (promo: DiscountPromo) => {
    const endsText = new Date(promo.endsAt).toLocaleString()
    const valLabel = formatPromoValueLabel(promo)
    setEmailPromo(promo)
    setRecipientMode("custom")
    setCustomEmails("")
    setEmailSubject(`${promo.title} — ${valLabel} (Ends ${endsText})`)
    setEmailHeadline(promo.bannerHeadline?.trim() || `${promo.title} — ${valLabel}`)
    setEmailIntro(
      promo.bannerSubtext?.trim() ||
        `This drop wasn't happening without you. Unlock ${valLabel} on ${
          promo.scope === "all"
            ? "all Zimthreads apparel, accessories & sneaker care services"
            : "our hand-picked drop selection"
        } until ${endsText}. Shop online before the clock runs out.`,
    )
    setEmailPreviewHtml(null)
    setEmailError(null)
  }

  const buildEmailPayloadForPromo = (promo: DiscountPromo) => {
    const eligibleProducts = activeProducts
      .filter((p) => promoAppliesToProduct(promo, p.id))
      .slice(0, 8)
      .map((p) => {
        const calc = calculateDiscountedPrice(p.price, promo)
        return {
          id: p.id,
          name: p.name,
          category: p.category,
          price: calc.finalPrice,
          originalPrice: p.price,
          img: p.img,
          description: p.description,
          badge: formatPromoBadge(promo),
          sizes: p.sizes,
        }
      })

    const eligibleServices = activeServices
      .filter((s) => promoAppliesToService(promo, s.id))
      .map((s) => {
        const calc = calculateDiscountedPrice(s.priceNumeric, promo)
        return {
          id: s.id,
          title: s.title,
          subtitle: s.subtitle,
          originalPrice: s.priceNumeric,
          discountedPrice: calc.finalPrice,
        }
      })

    const scopeText =
      promo.scope === "all"
        ? "All Items & Sneaker Care Services"
        : `${eligibleProducts.length} Products · ${eligibleServices.length} Services`

    return {
      adminToken: "Zimthreads200",
      subject: emailSubject.trim(),
      headline: emailHeadline.trim(),
      introMessage: emailIntro.trim(),
      products: eligibleProducts,
      promo: {
        title: promo.title,
        badgeLabel: formatPromoBadge(promo),
        discountLabel: formatPromoValueLabel(promo),
        endsAtText: new Date(promo.endsAt).toLocaleString(),
        scopeText,
        services: eligibleServices,
      },
      ctaText:
        eligibleProducts.length === 0 && eligibleServices.length > 0
          ? "Book Sneaker Care Now"
          : "Shop The Drop Now",
      ctaUrl:
        eligibleProducts.length === 0 && eligibleServices.length > 0
          ? "https://zimthreads.online/services"
          : "https://zimthreads.online/shop",
    }
  }

  const resolveRecipientEmails = (): string[] => {
    if (recipientMode === "custom") {
      return customEmails
        .split(",")
        .map((e) => e.trim())
        .filter((e) => e.includes("@"))
    }
    if (recipientMode === "all_customers") {
      return Array.from(
        new Set(customers.map((c) => c.email).filter((e) => e && e.includes("@"))),
      )
    }
    if (recipientMode === "vip_customers") {
      return Array.from(
        new Set(
          customers
            .filter((c) => c.status === "VIP")
            .map((c) => c.email)
            .filter((e) => e && e.includes("@")),
        ),
      )
    }
    return Array.from(
      new Set(
        (subscribers || []).map((s) => s.email).filter((e) => e && e.includes("@")),
      ),
    )
  }

  const handleLoadEmailPreview = async () => {
    if (!emailPromo) return
    setIsPreviewLoading(true)
    setEmailError(null)
    try {
      const payload = {
        ...buildEmailPayloadForPromo(emailPromo),
        to: "preview@zimthreads.online",
        recipientName: "VIP Member",
        previewOnly: true,
      }
      const res = await fetch("/api/send-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
      const data = await res.json()
      if (!res.ok || !data.html) {
        throw new Error(data.error || "Failed to generate preview.")
      }
      setEmailPreviewHtml(data.html)
    } catch (err: any) {
      setEmailError(err.message || "Could not load preview.")
    } finally {
      setIsPreviewLoading(false)
    }
  }

  const handleSendPromoEmail = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!emailPromo || isSendingEmail) return
    const recipients = resolveRecipientEmails()
    if (recipients.length === 0) {
      setEmailError("Please enter or select at least one valid email address.")
      return
    }
    if (!emailSubject.trim()) {
      setEmailError("Email subject is required.")
      return
    }

    setIsSendingEmail(true)
    setEmailError(null)
    try {
      const payload = {
        ...buildEmailPayloadForPromo(emailPromo),
        to: recipients.length === 1 ? recipients[0] : recipients,
        recipientName: recipientMode === "custom" && recipients.length === 1 ? "Valued Client" : "Zimthreads Collective",
      }
      const res = await fetch("/api/send-email", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })
      const data = await res.json()
      if (!res.ok) {
        throw new Error(data.error || "Failed to send promotional email.")
      }
      showToast(
        "Promo Email Sent!",
        `Dispatched "${emailPromo.title}" to ${recipients.length} recipient(s).`,
      )
      setEmailPromo(null)
    } catch (err: any) {
      setEmailError(err.message || "Failed to send promotional email.")
    } finally {
      setIsSendingEmail(false)
    }
  }

  const openNewModal = () => {
    setEditingPromoId(null)
    setTitle("")
    setBadgeLabel("")
    setBannerHeadline("")
    setBannerSubtext("")
    setDiscountType("percentage")
    setDiscountValue("20")
    setStartsAt("")
    const defaultEnd = new Date(Date.now() + 48 * 3600 * 1000)
    setEndsAt(toLocalDatetimeInputValue(defaultEnd.toISOString()))
    setActive(true)
    setScope("all")
    setTargetProductIds([])
    setTargetServiceIds([])
    setPickerTab("products")
    setPickerSearch("")
    setFormErrors({})
    setIsModalOpen(true)
  }

  const openEditModal = (promo: DiscountPromo) => {
    setEditingPromoId(promo.id)
    setTitle(promo.title)
    setBadgeLabel(promo.badgeLabel || "")
    setBannerHeadline(promo.bannerHeadline || "")
    setBannerSubtext(promo.bannerSubtext || "")
    setDiscountType(promo.discountType)
    setDiscountValue(String(promo.discountValue))
    setStartsAt(toLocalDatetimeInputValue(promo.startsAt))
    setEndsAt(toLocalDatetimeInputValue(promo.endsAt))
    setActive(promo.active)
    setScope(promo.scope)
    setTargetProductIds(promo.targetProductIds || [])
    setTargetServiceIds(promo.targetServiceIds || [])
    setPickerTab("products")
    setPickerSearch("")
    setFormErrors({})
    setIsModalOpen(true)
  }

  const applyDurationPreset = (hours?: number, endOfMonth?: boolean) => {
    const base = startsAt ? new Date(startsAt) : new Date()
    const baseTime = Number.isNaN(base.getTime()) ? Date.now() : base.getTime()
    let target: Date
    if (endOfMonth) {
      const d = new Date(baseTime)
      target = new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 0)
    } else {
      target = new Date(baseTime + (hours || 24) * 3600 * 1000)
    }
    setEndsAt(toLocalDatetimeInputValue(target.toISOString()))
    setFormErrors((prev) => ({ ...prev, endsAt: "" }))
  }

  const previewPromoForCalc: DiscountPromo = {
    id: "preview",
    title: title || "Promo",
    discountType,
    discountValue: Number(discountValue) || 0,
    scope,
    targetProductIds,
    targetServiceIds,
    endsAt: new Date(Date.now() + 86400000).toISOString(),
    active: true,
    createdAt: new Date().toISOString(),
  }

  const filteredPickerProducts = useMemo(() => {
    const q = pickerSearch.trim().toLowerCase()
    return activeProducts.filter(
      (p) =>
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q),
    )
  }, [activeProducts, pickerSearch])

  const filteredPickerServices = useMemo(() => {
    const q = pickerSearch.trim().toLowerCase()
    return activeServices.filter(
      (s) =>
        !q ||
        s.title.toLowerCase().includes(q) ||
        s.subtitle.toLowerCase().includes(q),
    )
  }, [activeServices, pickerSearch])

  const toggleProductTarget = (id: string) => {
    setTargetProductIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    )
    setFormErrors((prev) => ({ ...prev, scope: "" }))
  }

  const toggleServiceTarget = (id: string) => {
    setTargetServiceIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    )
    setFormErrors((prev) => ({ ...prev, scope: "" }))
  }

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault()
    const errs: Record<string, string> = {}

    if (!title.trim()) {
      errs.title = "Promo title is required."
    }

    const numVal = Number(discountValue)
    if (Number.isNaN(numVal) || numVal <= 0) {
      errs.discountValue = "Enter a discount value greater than 0."
    } else if (discountType === "percentage" && numVal > 95) {
      errs.discountValue = "Percentage discount cannot exceed 95%."
    }

    if (!endsAt) {
      errs.endsAt = "End date & time is required."
    } else {
      const endMs = new Date(endsAt).getTime()
      const startMs = startsAt ? new Date(startsAt).getTime() : Date.now()
      if (Number.isNaN(endMs)) {
        errs.endsAt = "Invalid end date."
      } else if (endMs <= startMs) {
        errs.endsAt = "End date & time must be after start time."
      }
    }

    if (
      scope === "specific" &&
      targetProductIds.length === 0 &&
      targetServiceIds.length === 0
    ) {
      errs.scope =
        "Select at least 1 product or service when using Specific scope."
    }

    if (Object.keys(errs).length > 0) {
      setFormErrors(errs)
      return
    }

    const payload = {
      title: title.trim(),
      badgeLabel: badgeLabel.trim() || undefined,
      bannerHeadline: bannerHeadline.trim() || undefined,
      bannerSubtext: bannerSubtext.trim() || undefined,
      discountType,
      discountValue: numVal,
      scope,
      targetProductIds: scope === "specific" ? targetProductIds : [],
      targetServiceIds: scope === "specific" ? targetServiceIds : [],
      startsAt: startsAt ? fromLocalDatetimeInputValue(startsAt) : undefined,
      endsAt: fromLocalDatetimeInputValue(endsAt),
      active,
    }

    if (editingPromoId) {
      updatePromo(editingPromoId, payload)
    } else {
      addPromo(payload)
    }
    setIsModalOpen(false)
  }

  const localTzName = useMemo(() => {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || "Local Time"
    } catch {
      return "Local Time"
    }
  }, [])

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold uppercase tracking-wider text-[#f9fafb]">
            Discount Promos
          </h1>
          <p className="text-xs text-[#9ca3af] mt-1">
            Schedule time-bound drops &amp; targeted item/service discounts
          </p>
        </div>
        <button
          type="button"
          onClick={openNewModal}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-[#4a5c2d] hover:bg-[#5a7038] text-white text-xs font-bold uppercase tracking-widest transition-colors focus-visible:outline-2 focus-visible:outline-[#86a84e]"
        >
          <PlusIcon className="w-4 h-4" />
          New Promo
        </button>
      </div>

      {/* Summary KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-[#1f2937] border border-[#374151] p-4">
          <div className="flex items-center gap-2 text-[11px] uppercase tracking-wider text-[#9ca3af] font-semibold">
            <span className="w-1.5 h-1.5 rounded-full bg-[#86a84e] animate-pulse" />
            Active Now
          </div>
          <div className="font-display text-3xl font-extrabold text-[#f9fafb] mt-1 tabular-nums">
            {kpis.activeCount}
          </div>
        </div>
        <div className="bg-[#1f2937] border border-[#374151] p-4">
          <div className="text-[11px] uppercase tracking-wider text-[#9ca3af] font-semibold">
            Scheduled
          </div>
          <div className="font-display text-3xl font-extrabold text-amber-300 mt-1 tabular-nums">
            {kpis.scheduledCount}
          </div>
        </div>
        <div className="bg-[#1f2937] border border-[#374151] p-4">
          <div className="text-[11px] uppercase tracking-wider text-[#9ca3af] font-semibold">
            Items &amp; Services Covered
          </div>
          <div className="font-display text-2xl font-extrabold text-[#86a84e] mt-1.5">
            {kpis.coveredSummary}
          </div>
        </div>
        <div className="bg-[#1f2937] border border-[#374151] p-4">
          <div className="text-[11px] uppercase tracking-wider text-[#9ca3af] font-semibold">
            Next Expiry
          </div>
          <div className="font-mono text-sm sm:text-base font-bold text-[#f9fafb] mt-2 tabular-nums">
            {kpis.nextExpiryIso
              ? formatCountdownCompact(kpis.nextExpiryIso, now)
              : "—"}
          </div>
        </div>
      </div>

      {/* Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {(["all", "active", "scheduled", "paused", "expired"] as const).map(
          (st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 text-xs font-bold uppercase tracking-wider border transition-colors ${
                statusFilter === st
                  ? "bg-[#4a5c2d]/30 border-[#86a84e] text-[#86a84e]"
                  : "bg-[#1f2937] border-[#374151] text-[#9ca3af] hover:text-white"
              }`}
            >
              {st}
            </button>
          ),
        )}
      </div>

      {/* Promo List */}
      {isHydrating && promos.length === 0 ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="animate-pulse bg-[#1f2937] h-20 border border-[#374151]"
            />
          ))}
        </div>
      ) : filteredPromos.length === 0 ? (
        <div className="border border-dashed border-[#374151] bg-[#1f2937]/40 p-12 text-center">
          <SparklesIcon className="w-8 h-8 text-[#86a84e] mx-auto mb-3" />
          <h3 className="font-display text-xl font-bold uppercase tracking-wider text-white">
            {promos.length === 0
              ? "No Promos Configured"
              : "No Promos Match Filter"}
          </h3>
          <p className="text-xs text-[#9ca3af] max-w-md mx-auto mt-1.5 mb-5">
            Create time-bound discount drops for all items &amp; services, or
            target specific streetwear pieces and sneaker care tiers.
          </p>
          {promos.length === 0 && (
            <button
              type="button"
              onClick={openNewModal}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#4a5c2d] hover:bg-[#5a7038] text-white text-xs font-bold uppercase tracking-widest transition-colors"
            >
              <PlusIcon className="w-4 h-4" />
              Create First Promo
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {filteredPromos.map((promo) => {
            const status = getPromoStatus(promo, now)
            const statusStyles: Record<PromoStatus, string> = {
              active:
                "bg-emerald-950/80 border-emerald-700 text-emerald-300",
              scheduled: "bg-amber-950/80 border-amber-700 text-amber-300",
              paused: "bg-[#374151] border-[#4b5563] text-[#9ca3af]",
              expired: "bg-red-950/60 border-red-900/60 text-red-300",
            }
            const scopeText =
              promo.scope === "all"
                ? "All Items & Services"
                : `${promo.targetProductIds?.length || 0} Products · ${promo.targetServiceIds?.length || 0} Services`

            return (
              <div
                key={promo.id}
                className="bg-[#1f2937] border border-[#374151] hover:border-[#86a84e]/60 transition-colors p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-2 min-w-0">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span
                      className={`inline-flex items-center gap-1.5 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider border ${statusStyles[status]}`}
                    >
                      {status === "active" && (
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      )}
                      {status}
                    </span>
                    <span className="bg-[#86a84e] text-black font-black text-[10px] px-2 py-0.5 uppercase tracking-wider">
                      {formatPromoBadge(promo)}
                    </span>
                    <h3 className="font-display text-lg font-extrabold uppercase tracking-wide text-white truncate">
                      {promo.title}
                    </h3>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#9ca3af]">
                    <span className="text-[#f9fafb] font-semibold">
                      {formatPromoValueLabel(promo)}
                    </span>
                    <span>•</span>
                    <span>{scopeText}</span>
                    <span>•</span>
                    <span>
                      Ends:{" "}
                      <span className="text-[#d1d5db]">
                        {new Date(promo.endsAt).toLocaleString()}
                      </span>
                    </span>
                    {status === "active" && (
                      <>
                        <span>•</span>
                        <span className="font-mono tabular-nums text-[#86a84e] font-bold">
                          {formatCountdownCompact(promo.endsAt, now)}
                        </span>
                      </>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={promo.active}
                    aria-label={`Toggle ${promo.title} active`}
                    onClick={() => togglePromoActive(promo.id)}
                    className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-[#86a84e] ${
                      promo.active ? "bg-[#4a5c2d]" : "bg-[#374151]"
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                        promo.active ? "translate-x-6" : "translate-x-1"
                      }`}
                    />
                  </button>

                  <button
                    type="button"
                    onClick={() => openSendEmailModal(promo)}
                    className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#86a84e] hover:text-black hover:bg-[#86a84e] border border-[#86a84e]/60 px-3 py-1.5 transition-colors"
                  >
                    <MailIcon className="w-3.5 h-3.5" />
                    Send Email
                  </button>

                  <button
                    type="button"
                    onClick={() => openEditModal(promo)}
                    className="text-xs font-semibold text-[#d1d5db] hover:text-white border border-[#374151] hover:border-[#86a84e] px-3 py-1.5 transition-colors"
                  >
                    Edit
                  </button>

                  {confirmDeleteId === promo.id ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          deletePromo(promo.id)
                          setConfirmDeleteId(null)
                        }}
                        className="text-[11px] font-bold uppercase bg-red-600 hover:bg-red-700 text-white px-2.5 py-1.5"
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(null)}
                        className="text-[11px] text-[#9ca3af] hover:text-white px-2 py-1.5"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      aria-label={`Delete ${promo.title}`}
                      onClick={() => setConfirmDeleteId(promo.id)}
                      className="text-red-400 hover:bg-red-950/60 p-1.5 border border-transparent hover:border-red-900/60 transition-colors"
                    >
                      <TrashIcon className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Send Promo Email Modal */}
      {emailPromo && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#1f2937] border border-[#374151] w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 sm:p-8 animate-scale-up">
            <div className="flex items-center justify-between border-b border-[#374151] pb-4 mb-5">
              <div>
                <h2 className="font-display text-2xl font-extrabold uppercase tracking-wider text-white">
                  Send Promo Email
                </h2>
                <p className="text-xs text-[#86a84e] font-semibold mt-0.5">
                  {emailPromo.title} ({formatPromoValueLabel(emailPromo)})
                </p>
              </div>
              <button
                type="button"
                aria-label="Close email modal"
                onClick={() => setEmailPromo(null)}
                className="text-[#9ca3af] hover:text-white p-1"
              >
                <CloseIcon className="w-5 h-5" />
              </button>
            </div>

            <div className="flex items-center gap-2 mb-5">
              <button
                type="button"
                onClick={() => setEmailPreviewHtml(null)}
                className={`px-3 py-1.5 text-xs font-bold uppercase tracking-wider border ${
                  !emailPreviewHtml
                    ? "bg-[#4a5c2d] border-[#86a84e] text-white"
                    : "bg-[#111827] border-[#374151] text-[#9ca3af]"
                }`}
              >
                Compose
              </button>
              <button
                type="button"
                onClick={handleLoadEmailPreview}
                disabled={isPreviewLoading}
                className={`px-3 py-1.5 text-xs font-bold uppercase tracking-wider border ${
                  emailPreviewHtml
                    ? "bg-[#4a5c2d] border-[#86a84e] text-white"
                    : "bg-[#111827] border-[#374151] text-[#9ca3af] hover:text-white"
                }`}
              >
                {isPreviewLoading ? "Rendering..." : "Preview HTML Email"}
              </button>
            </div>

            {emailError && (
              <div className="mb-4 p-3 bg-red-950/70 border border-red-700 text-xs text-red-200">
                {emailError}
              </div>
            )}

            {emailPreviewHtml ? (
              <div className="space-y-4">
                <iframe
                  title="Promo Email Preview"
                  srcDoc={emailPreviewHtml}
                  className="w-full h-[460px] border border-[#374151] bg-[#0b0f17]"
                />
                <div className="flex justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setEmailPreviewHtml(null)}
                    className="px-4 py-2 text-xs font-bold uppercase tracking-wider text-[#9ca3af] hover:text-white border border-[#374151]"
                  >
                    Back to Edit
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSendPromoEmail} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#d1d5db] mb-1.5">
                    Recipients
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-2">
                    {[
                      { id: "custom", label: "Custom Email" },
                      {
                        id: "all_customers",
                        label: `Customers (${customers.length})`,
                      },
                      {
                        id: "vip_customers",
                        label: `VIPs (${customers.filter((c) => c.status === "VIP").length})`,
                      },
                      {
                        id: "subscribers",
                        label: `Subscribers (${subscribers?.length || 0})`,
                      },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setRecipientMode(opt.id as any)}
                        className={`py-2 px-2 text-[11px] font-bold uppercase tracking-wider border text-center ${
                          recipientMode === opt.id
                            ? "bg-[#4a5c2d]/30 border-[#86a84e] text-[#86a84e]"
                            : "bg-[#111827] border-[#374151] text-[#9ca3af]"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                  {recipientMode === "custom" && (
                    <input
                      type="text"
                      value={customEmails}
                      onChange={(e) => setCustomEmails(e.target.value)}
                      placeholder="e.g. anesumupesa@gmail.com (comma-separated for multiple)"
                      className="w-full bg-[#111827] border border-[#374151] px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#86a84e]"
                    />
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#d1d5db] mb-1.5">
                    Subject Line *
                  </label>
                  <input
                    type="text"
                    value={emailSubject}
                    onChange={(e) => setEmailSubject(e.target.value)}
                    className="w-full bg-[#111827] border border-[#374151] px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#86a84e]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#d1d5db] mb-1.5">
                    Email Headline
                  </label>
                  <input
                    type="text"
                    value={emailHeadline}
                    onChange={(e) => setEmailHeadline(e.target.value)}
                    className="w-full bg-[#111827] border border-[#374151] px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#86a84e]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#d1d5db] mb-1.5">
                    Message Body
                  </label>
                  <textarea
                    rows={4}
                    value={emailIntro}
                    onChange={(e) => setEmailIntro(e.target.value)}
                    className="w-full bg-[#111827] border border-[#374151] px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#86a84e]"
                  />
                </div>

                <div className="flex items-center justify-end gap-3 border-t border-[#374151] pt-4">
                  <button
                    type="button"
                    onClick={() => setEmailPromo(null)}
                    className="px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-[#9ca3af] hover:text-white border border-[#374151]"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSendingEmail}
                    className="inline-flex items-center gap-2 px-6 py-2.5 bg-[#4a5c2d] hover:bg-[#5a7038] disabled:opacity-50 text-white text-xs font-bold uppercase tracking-widest transition-colors"
                  >
                    <MailIcon className="w-4 h-4" />
                    {isSendingEmail ? "Sending..." : "Send Promo Email"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* Create / Edit Promo Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#1f2937] border border-[#374151] w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 sm:p-8 animate-scale-up">
            <div className="flex items-center justify-between border-b border-[#374151] pb-4 mb-6">
              <div>
                <h2 className="font-display text-2xl font-extrabold uppercase tracking-wider text-white">
                  {editingPromoId ? "Edit Discount Promo" : "Create Discount Promo"}
                </h2>
                <p className="text-xs text-[#9ca3af] mt-0.5">
                  Configure discount value, end time, and eligible items or services.
                </p>
              </div>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setIsModalOpen(false)}
                className="text-[#9ca3af] hover:text-white p-1"
              >
                <CloseIcon className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-5">
              {/* Title & Badge */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#d1d5db] mb-1.5">
                    Promo Title *
                  </label>
                  <input
                    type="text"
                    value={title}
                    onChange={(e) => {
                      setTitle(e.target.value)
                      setFormErrors((p) => ({ ...p, title: "" }))
                    }}
                    placeholder="e.g. Zimthreads Heritage Flash Drop"
                    className={`w-full bg-[#111827] border px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#86a84e] ${
                      formErrors.title ? "border-red-500" : "border-[#374151]"
                    }`}
                  />
                  {formErrors.title && (
                    <p className="text-xs text-red-400 mt-1">{formErrors.title}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#d1d5db] mb-1.5">
                    Badge Override
                  </label>
                  <input
                    type="text"
                    maxLength={16}
                    value={badgeLabel}
                    onChange={(e) => setBadgeLabel(e.target.value)}
                    placeholder={
                      discountType === "percentage"
                        ? `-${discountValue || 20}%`
                        : `SAVE RS ${discountValue || 100}`
                    }
                    className="w-full bg-[#111827] border border-[#374151] px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#86a84e]"
                  />
                </div>
              </div>

              {/* Banner Headline & Subtext */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#d1d5db] mb-1.5">
                    Storefront Headline (Optional)
                  </label>
                  <input
                    type="text"
                    value={bannerHeadline}
                    onChange={(e) => setBannerHeadline(e.target.value)}
                    placeholder="e.g. TO THOSE IN THE COLLECTIVE"
                    className="w-full bg-[#111827] border border-[#374151] px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#86a84e]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#d1d5db] mb-1.5">
                    Storefront Subtext (Optional)
                  </label>
                  <input
                    type="text"
                    value={bannerSubtext}
                    onChange={(e) => setBannerSubtext(e.target.value)}
                    placeholder="e.g. Limited time drop on selected pieces"
                    className="w-full bg-[#111827] border border-[#374151] px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#86a84e]"
                  />
                </div>
              </div>

              {/* Discount Type & Value */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#d1d5db] mb-1.5">
                    Discount Type
                  </label>
                  <div className="grid grid-cols-2 border border-[#374151] bg-[#111827] p-1">
                    <button
                      type="button"
                      onClick={() => setDiscountType("percentage")}
                      className={`py-2 text-xs font-bold uppercase tracking-wider transition-colors ${
                        discountType === "percentage"
                          ? "bg-[#4a5c2d] text-white"
                          : "text-[#9ca3af] hover:text-white"
                      }`}
                    >
                      Percentage (% OFF)
                    </button>
                    <button
                      type="button"
                      onClick={() => setDiscountType("fixed")}
                      className={`py-2 text-xs font-bold uppercase tracking-wider transition-colors ${
                        discountType === "fixed"
                          ? "bg-[#4a5c2d] text-white"
                          : "text-[#9ca3af] hover:text-white"
                      }`}
                    >
                      Fixed (Rs OFF)
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#d1d5db] mb-1.5">
                    Discount Value *
                  </label>
                  <div className="relative flex items-center">
                    {discountType === "fixed" && (
                      <span className="absolute left-3.5 text-xs font-bold text-[#9ca3af]">
                        Rs
                      </span>
                    )}
                    <input
                      type="number"
                      min="1"
                      max={discountType === "percentage" ? 95 : undefined}
                      value={discountValue}
                      onChange={(e) => {
                        setDiscountValue(e.target.value)
                        setFormErrors((p) => ({ ...p, discountValue: "" }))
                      }}
                      className={`w-full bg-[#111827] border py-2.5 text-sm text-white font-mono focus:outline-none focus:border-[#86a84e] ${
                        discountType === "fixed" ? "pl-10 pr-4" : "pl-3.5 pr-10"
                      } ${
                        formErrors.discountValue
                          ? "border-red-500"
                          : "border-[#374151]"
                      }`}
                    />
                    {discountType === "percentage" && (
                      <span className="absolute right-3.5 text-xs font-bold text-[#9ca3af]">
                        %
                      </span>
                    )}
                  </div>
                  {formErrors.discountValue && (
                    <p className="text-xs text-red-400 mt-1">
                      {formErrors.discountValue}
                    </p>
                  )}
                </div>
              </div>

              {/* Schedule Window */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#d1d5db] mb-1.5">
                    Starts At (Optional — Immediate if blank)
                  </label>
                  <input
                    type="datetime-local"
                    value={startsAt}
                    onChange={(e) => setStartsAt(e.target.value)}
                    className="w-full bg-[#111827] border border-[#374151] px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#86a84e]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#d1d5db] mb-1.5">
                    Runs Until (End Date &amp; Time) *
                  </label>
                  <input
                    type="datetime-local"
                    value={endsAt}
                    onChange={(e) => {
                      setEndsAt(e.target.value)
                      setFormErrors((p) => ({ ...p, endsAt: "" }))
                    }}
                    className={`w-full bg-[#111827] border px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-[#86a84e] ${
                      formErrors.endsAt ? "border-red-500" : "border-[#374151]"
                    }`}
                  />
                  <div className="flex flex-wrap items-center gap-1.5 mt-2">
                    <span className="text-[10px] text-[#9ca3af] mr-1">
                      {localTzName}:
                    </span>
                    {[
                      { label: "+24h", hours: 24 },
                      { label: "+48h", hours: 48 },
                      { label: "+7 Days", hours: 168 },
                    ].map((preset) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => applyDurationPreset(preset.hours)}
                        className="text-[10px] font-bold uppercase px-2 py-0.5 bg-[#111827] border border-[#374151] hover:border-[#86a84e] text-[#d1d5db]"
                      >
                        {preset.label}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => applyDurationPreset(undefined, true)}
                      className="text-[10px] font-bold uppercase px-2 py-0.5 bg-[#111827] border border-[#374151] hover:border-[#86a84e] text-[#d1d5db]"
                    >
                      End of Month
                    </button>
                  </div>
                  {formErrors.endsAt && (
                    <p className="text-xs text-red-400 mt-1">{formErrors.endsAt}</p>
                  )}
                </div>
              </div>

              {/* Scope Selector */}
              <div className="space-y-3">
                <label className="block text-xs font-bold uppercase tracking-wider text-[#d1d5db]">
                  Promo Scope *
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setScope("all")
                      setFormErrors((p) => ({ ...p, scope: "" }))
                    }}
                    className={`p-3.5 text-left border transition-colors ${
                      scope === "all"
                        ? "bg-[#4a5c2d]/20 border-[#86a84e]"
                        : "bg-[#111827] border-[#374151] hover:border-[#6b7280]"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-white">
                        All Items &amp; Services
                      </span>
                      {scope === "all" && (
                        <CheckIcon className="w-4 h-4 text-[#86a84e]" />
                      )}
                    </div>
                    <p className="text-[11px] text-[#9ca3af] mt-1">
                      Applies storewide across every product and sneaker care
                      service.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setScope("specific")}
                    className={`p-3.5 text-left border transition-colors ${
                      scope === "specific"
                        ? "bg-[#4a5c2d]/20 border-[#86a84e]"
                        : "bg-[#111827] border-[#374151] hover:border-[#6b7280]"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-white">
                        Specific Items &amp; Services
                      </span>
                      {scope === "specific" && (
                        <CheckIcon className="w-4 h-4 text-[#86a84e]" />
                      )}
                    </div>
                    <p className="text-[11px] text-[#9ca3af] mt-1">
                      Hand-pick individual products and services for this promo.
                    </p>
                  </button>
                </div>

                {/* Targeted Scope Picker */}
                {scope === "specific" && (
                  <div className="bg-[#111827] border border-[#374151] p-3.5 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setPickerTab("products")}
                          className={`px-3 py-1.5 text-xs font-bold uppercase tracking-wider border ${
                            pickerTab === "products"
                              ? "bg-[#4a5c2d] border-[#86a84e] text-white"
                              : "bg-[#1f2937] border-[#374151] text-[#9ca3af]"
                          }`}
                        >
                          Products ({targetProductIds.length})
                        </button>
                        <button
                          type="button"
                          onClick={() => setPickerTab("services")}
                          className={`px-3 py-1.5 text-xs font-bold uppercase tracking-wider border ${
                            pickerTab === "services"
                              ? "bg-[#4a5c2d] border-[#86a84e] text-white"
                              : "bg-[#1f2937] border-[#374151] text-[#9ca3af]"
                          }`}
                        >
                          Services ({targetServiceIds.length})
                        </button>
                      </div>

                      <div className="flex items-center gap-3 text-[11px]">
                        <button
                          type="button"
                          onClick={() => {
                            if (pickerTab === "products") {
                              const visibleIds = filteredPickerProducts.map(
                                (p) => p.id,
                              )
                              setTargetProductIds((prev) =>
                                Array.from(new Set([...prev, ...visibleIds])),
                              )
                            } else {
                              const visibleIds = filteredPickerServices.map(
                                (s) => s.id,
                              )
                              setTargetServiceIds((prev) =>
                                Array.from(new Set([...prev, ...visibleIds])),
                              )
                            }
                            setFormErrors((p) => ({ ...p, scope: "" }))
                          }}
                          className="text-[#86a84e] hover:underline font-semibold"
                        >
                          Select All Visible
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (pickerTab === "products") {
                              setTargetProductIds([])
                            } else {
                              setTargetServiceIds([])
                            }
                          }}
                          className="text-[#9ca3af] hover:text-white"
                        >
                          Clear
                        </button>
                      </div>
                    </div>

                    <div className="relative">
                      <SearchIcon className="w-4 h-4 text-[#9ca3af] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={pickerSearch}
                        onChange={(e) => setPickerSearch(e.target.value)}
                        placeholder={`Search ${pickerTab}...`}
                        className="w-full bg-[#1f2937] border border-[#374151] pl-9 pr-3 py-2 text-xs text-white focus:outline-none focus:border-[#86a84e]"
                      />
                    </div>

                    <div className="max-h-56 overflow-y-auto border border-[#374151] divide-y divide-[#374151]">
                      {pickerTab === "products"
                        ? filteredPickerProducts.map((prod) => {
                            const checked = targetProductIds.includes(prod.id)
                            const calc = calculateDiscountedPrice(
                              prod.price,
                              previewPromoForCalc,
                            )
                            return (
                              <label
                                key={prod.id}
                                className="flex items-center justify-between gap-3 p-2.5 hover:bg-[#1f2937] cursor-pointer"
                              >
                                <div className="flex items-center gap-3 min-w-0">
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={() =>
                                      toggleProductTarget(prod.id)
                                    }
                                    className="accent-[#86a84e] w-4 h-4 shrink-0"
                                  />
                                  <img
                                    src={prod.img}
                                    alt={prod.name}
                                    className="w-9 h-9 object-cover bg-[#1f2937] shrink-0"
                                  />
                                  <div className="min-w-0">
                                    <div className="text-xs font-semibold text-white truncate">
                                      {prod.name}
                                    </div>
                                    <div className="text-[10px] text-[#9ca3af]">
                                      {prod.category}
                                    </div>
                                  </div>
                                </div>
                                <div className="text-right shrink-0 font-mono text-xs">
                                  <span className="text-[#9ca3af]">
                                    Rs {prod.price.toLocaleString()}
                                  </span>
                                  {calc.discountAmount > 0 && (
                                    <span className="text-[#86a84e] font-bold ml-1.5">
                                      → Rs {calc.finalPrice.toLocaleString()}
                                    </span>
                                  )}
                                </div>
                              </label>
                            )
                          })
                        : filteredPickerServices.map((srv) => {
                            const checked = targetServiceIds.includes(srv.id)
                            const calc = calculateDiscountedPrice(
                              srv.priceNumeric,
                              previewPromoForCalc,
                            )
                            return (
                              <label
                                key={srv.id}
                                className="flex items-center justify-between gap-3 p-2.5 hover:bg-[#1f2937] cursor-pointer"
                              >
                                <div className="flex items-center gap-3 min-w-0">
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={() => toggleServiceTarget(srv.id)}
                                    className="accent-[#86a84e] w-4 h-4 shrink-0"
                                  />
                                  <div className="min-w-0">
                                    <div className="text-xs font-semibold text-white truncate">
                                      {srv.title}
                                    </div>
                                    <div className="text-[10px] text-[#9ca3af] truncate">
                                      {srv.subtitle}
                                    </div>
                                  </div>
                                </div>
                                <div className="text-right shrink-0 font-mono text-xs">
                                  <span className="text-[#9ca3af]">
                                    Rs {srv.priceNumeric.toLocaleString()}
                                  </span>
                                  {calc.discountAmount > 0 && (
                                    <span className="text-[#86a84e] font-bold ml-1.5">
                                      → Rs {calc.finalPrice.toLocaleString()}
                                    </span>
                                  )}
                                </div>
                              </label>
                            )
                          })}
                    </div>

                    <div className="text-[11px] text-[#9ca3af] flex items-center justify-between">
                      <span>
                        Selected:{" "}
                        <strong className="text-white">
                          {targetProductIds.length} Products
                        </strong>
                        ,{" "}
                        <strong className="text-white">
                          {targetServiceIds.length} Services
                        </strong>
                      </span>
                    </div>
                  </div>
                )}

                {formErrors.scope && (
                  <p className="text-xs text-red-400">{formErrors.scope}</p>
                )}
              </div>

              {/* Active Toggle */}
              <label className="flex items-center gap-3 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={active}
                  onChange={(e) => setActive(e.target.checked)}
                  className="accent-[#86a84e] w-4 h-4"
                />
                <span className="text-xs font-semibold text-[#f9fafb]">
                  Enable promo immediately (uncheck to save as paused draft)
                </span>
              </label>

              {/* Actions */}
              <div className="flex items-center justify-end gap-3 border-t border-[#374151] pt-4">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2.5 text-xs font-bold uppercase tracking-wider text-[#9ca3af] hover:text-white border border-[#374151]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 bg-[#4a5c2d] hover:bg-[#5a7038] text-white text-xs font-bold uppercase tracking-widest transition-colors"
                >
                  {editingPromoId ? "Save Changes" : "Create Promo"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
