import { useState, useMemo, useEffect } from "react"
import { Product } from "@/store/seedData"
import { useStore } from "@/store/StoreContext"
import { getProductDiscount, formatPromoBadge } from "@/lib/promos"
import { CloseIcon } from "@/components/Icons"

interface ProductModalProps {
  product: Product | null
  onClose: () => void
}

export default function ProductModal({ product, onClose }: ProductModalProps) {
  const { addToCart, promos } = useStore()
  const [selectedSize, setSelectedSize] = useState<string>("")
  const [selectedPriceOptionId, setSelectedPriceOptionId] = useState<string>("")
  const [quantity, setQuantity] = useState<number>(1)
  const [activeImageIdx, setActiveImageIdx] = useState<number>(0)
  const [touchStart, setTouchStart] = useState<number | null>(null)
  const [isCustomizing, setIsCustomizing] = useState<boolean>(false)
  const [customName, setCustomName] = useState<string>("")

  // Reset active image index, size and custom options when product changes
  useEffect(() => {
    setActiveImageIdx(0)
    setSelectedSize("")
    setSelectedPriceOptionId("")
    setQuantity(1)
    setIsCustomizing(false)
    setCustomName("")
  }, [product?.id])

  // Derive gallery views
  const gallery = useMemo(() => {
    if (!product) return []
    if (product.views && product.views.length > 0) {
      return product.views
    }
    if (product.images && product.images.length > 0) {
      return product.images.map((url, i) => ({
        label: i === 0 ? "Front View" : i === 1 ? "Back View" : `View ${i + 1}`,
        url,
      }))
    }
    return [{ label: "Front View", url: product.img }]
  }, [product])

  if (!product) return null

  const activeImage = gallery[activeImageIdx] || gallery[0]

  const hasPriceOptions = Boolean(
    product.priceOptions && product.priceOptions.length > 0,
  )
  const priceOptions = product.priceOptions || []
  const activePriceOptions = priceOptions.filter((po) => po.active)

  const selectedPriceOption = (() => {
    if (!hasPriceOptions) return undefined
    if (selectedPriceOptionId) {
      const found = priceOptions.find(
        (po) =>
          po.id === selectedPriceOptionId ||
          `${po.label}-${po.price}` === selectedPriceOptionId,
      )
      if (found) return found
    }
    // Default to the first active option
    return activePriceOptions[0]
  })()

  // If price options exist, cannot add if no option is selected or if selected option is inactive
  const isPriceOptionUnavailable =
    hasPriceOptions && (!selectedPriceOption || !selectedPriceOption.active)

  const basePrice = selectedPriceOption
    ? selectedPriceOption.price
    : product.price
  const customPrice = product.customNamePrice ?? 50
  const isCustomActive = isCustomizing && customName.trim().length > 0
  const isCustomRequiredButEmpty = isCustomizing && !customName.trim()
  const unitPrice = basePrice + (isCustomActive ? customPrice : 0)

  const currentSize =
    selectedSize || (product.sizes ? product.sizes[0] : undefined)

  const handleAdd = () => {
    if (isCustomRequiredButEmpty || isPriceOptionUnavailable) return

    const isMultiStyle =
      gallery.length > 1 &&
      activeImage.label &&
      !activeImage.label.toLowerCase().includes("view")

    const itemToAdd: Product = {
      ...product,
      name: isMultiStyle
        ? `${product.name} - ${activeImage.label}`
        : product.name,
      img: activeImage.url,
    }
    addToCart(
      itemToAdd,
      quantity,
      currentSize,
      isCustomActive ? customName.trim().toUpperCase() : undefined,
      selectedPriceOption ? selectedPriceOption.price : undefined,
      selectedPriceOption ? selectedPriceOption.label : undefined,
    )
    onClose()
  }

  const handlePrevImage = () => {
    setActiveImageIdx((prev) => (prev === 0 ? gallery.length - 1 : prev - 1))
  }

  const handleNextImage = () => {
    setActiveImageIdx((prev) => (prev === gallery.length - 1 ? 0 : prev + 1))
  }

  const handleTouchStart = (e: React.TouchEvent) => {
    setTouchStart(e.targetTouches[0].clientX)
  }

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStart === null) return
    const touchEnd = e.changedTouches[0].clientX
    const diff = touchStart - touchEnd
    if (Math.abs(diff) > 40) {
      if (diff > 0) {
        handleNextImage()
      } else {
        handlePrevImage()
      }
    }
    setTouchStart(null)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-xs">
      <div className="fixed inset-0" onClick={onClose} />
      <div className="relative bg-white border border-[#e5e1d8] w-full max-w-3xl max-h-[92vh] overflow-y-auto shadow-2xl z-10 grid grid-cols-1 md:grid-cols-12 animate-scale-up">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-3 right-3 z-30 w-8 h-8 rounded-full bg-white/95 border border-[#e5e1d8] flex items-center justify-center text-[#1a1a1a] hover:bg-black hover:text-white transition-colors shadow-md cursor-pointer"
          aria-label="Close modal"
        >
          <CloseIcon className="w-3.5 h-3.5" />
        </button>

        {/* ================= Left Column: Interactive Slide Panel ================= */}
        <div className="md:col-span-6 bg-[#f5f2ec] flex flex-col justify-between relative border-b md:border-b-0 md:border-r border-[#e5e1d8] select-none">
          {/* Top Bar: View Switcher Tabs & Pre-order Badge */}
          <div className="p-3 sm:p-4 flex items-center justify-between gap-2 z-20">
            {gallery.length > 1 && gallery.length <= 3 ? (
              <div className="inline-flex bg-white/90 backdrop-blur-xs border border-[#e5e1d8] p-0.5 shadow-xs">
                {gallery.map((view, idx) => (
                  <button
                    key={view.label}
                    type="button"
                    onClick={() => setActiveImageIdx(idx)}
                    className={`px-2.5 py-1 text-[9px] sm:text-[10px] font-extrabold uppercase tracking-wider transition-colors cursor-pointer ${
                      activeImageIdx === idx
                        ? "bg-[#1a1a1a] text-white"
                        : "text-[#6b7280] hover:text-[#1a1a1a]"
                    }`}
                  >
                    {view.label}
                  </button>
                ))}
              </div>
            ) : gallery.length > 3 ? (
              <div className="inline-flex items-center gap-1.5 bg-white/90 backdrop-blur-xs border border-[#e5e1d8] px-2.5 py-1 shadow-xs">
                <span className="text-[9px] font-extrabold text-[#4a5c2d] uppercase tracking-wider">
                  Option {activeImageIdx + 1}/{gallery.length}
                </span>
                <span className="text-[#d1d5db]">|</span>
                <span className="text-[9px] font-bold text-[#1a1a1a] uppercase truncate max-w-[130px] sm:max-w-[180px]">
                  {gallery[activeImageIdx]?.label}
                </span>
              </div>
            ) : (
              <div />
            )}

            {(product.isPresale || product.isPreorder) && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#4a5c2d] text-white text-[9px] font-extrabold uppercase tracking-wider shadow-xs">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-300 animate-ping" />
                <span>{product.isPresale ? "PRESALE" : "PRE-ORDER"}</span>
              </span>
            )}
          </div>

          {/* Main Slide Image Container with Touch Support */}
          <div
            className="relative flex-1 min-h-[300px] sm:min-h-[360px] flex items-center justify-center overflow-hidden px-4"
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
          >
            {/* Main Image with Smooth Fade/Scale */}
            <img
              key={activeImage.url}
              src={activeImage.url}
              alt={`${product.name} - ${activeImage.label}`}
              className="max-h-[340px] sm:max-h-[400px] w-auto max-w-full object-contain drop-shadow-md transition-all duration-300"
            />

            {/* Left Chevron Button */}
            {gallery.length > 1 && (
              <button
                type="button"
                onClick={handlePrevImage}
                className="absolute left-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/90 border border-[#e5e1d8] flex items-center justify-center text-[#1a1a1a] hover:bg-black hover:text-white transition-colors shadow-md cursor-pointer z-10"
                aria-label="Previous view"
              >
                ‹
              </button>
            )}

            {/* Right Chevron Button */}
            {gallery.length > 1 && (
              <button
                type="button"
                onClick={handleNextImage}
                className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/90 border border-[#e5e1d8] flex items-center justify-center text-[#1a1a1a] hover:bg-black hover:text-white transition-colors shadow-md cursor-pointer z-10"
                aria-label="Next view"
              >
                ›
              </button>
            )}
          </div>

          {/* Bottom Thumbnails Strip */}
          {gallery.length > 1 && (
            <div className="p-2 sm:p-2.5 bg-white/80 border-t border-[#e5e1d8] flex items-center gap-2 overflow-x-auto scrollbar-hide">
              {gallery.map((view, idx) => (
                <button
                  key={view.label + idx}
                  type="button"
                  onClick={() => setActiveImageIdx(idx)}
                  className={`flex items-center gap-1.5 px-2 py-1 border transition-all cursor-pointer bg-white shrink-0 ${
                    activeImageIdx === idx
                      ? "border-[#1a1a1a] ring-2 ring-[#1a1a1a]/20 shadow-xs"
                      : "border-[#e5e1d8] opacity-65 hover:opacity-100"
                  }`}
                >
                  <img
                    src={view.url}
                    alt={view.label}
                    className="w-6 h-6 sm:w-7 sm:h-7 object-contain bg-[#f5f2ec]"
                  />
                  <span className="text-[8px] sm:text-[9px] font-bold uppercase tracking-wider text-[#1a1a1a] whitespace-nowrap">
                    {view.label}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* ================= Right Column: Product Specs & Actions ================= */}
        <div className="md:col-span-6 p-5 sm:p-7 flex flex-col justify-between">
          <div>
            {/* Category & Availability */}
            <div className="flex items-center gap-2 mb-2">
              <span className="text-[10px] font-bold tracking-widest uppercase text-[#4a5c2d] bg-[#4a5c2d]/10 px-2 py-0.5">
                {product.category}
              </span>
              <span className="text-xs text-[#6b7280]">
                {product.isPresale
                  ? "Limited Presale Drop"
                  : product.isPreorder
                    ? "Limited Pre-Order"
                    : product.stock > 0
                      ? `${product.stock} in stock`
                      : "Out of Stock"}
              </span>
            </div>

            {/* Product Title */}
            <h3 className="font-display text-xl sm:text-2xl font-extrabold uppercase text-[#1a1a1a] leading-tight mb-2">
              {product.name}
            </h3>

            {/* Active Style Indicator if multi-option */}
            {gallery.length > 1 && (
              <div className="mb-3 px-3 py-2 bg-[#fbf9f6] border border-[#e5e1d8] flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[#6b7280]">
                  Option Selected:
                </span>
                <span className="text-xs font-extrabold uppercase text-[#1a1a1a] tracking-wide">
                  {activeImage.label}
                </span>
              </div>
            )}

            {/* Price */}
            <div className="flex items-baseline gap-2.5 mb-4 flex-wrap">
              {(() => {
                const { finalPrice, discountAmount, appliedPromo } =
                  getProductDiscount(product.id, unitPrice, promos)
                if (discountAmount > 0 && appliedPromo) {
                  return (
                    <>
                      <p className="font-display text-2xl font-extrabold text-[#4a5c2d]">
                        <span className="sr-only">Discounted price: </span>
                        Rs {finalPrice}
                      </p>
                      <span className="font-mono text-sm text-[#9ca3af] line-through">
                        <span className="sr-only">Original price: </span>
                        Rs {unitPrice}
                      </span>
                      <span className="bg-[#86a84e] text-[#0a0c0b] text-[10px] font-black uppercase px-2 py-0.5 tracking-wider">
                        {formatPromoBadge(appliedPromo)}
                      </span>
                    </>
                  )
                }
                return (
                  <p className="font-display text-2xl font-bold text-[#4a5c2d]">
                    Rs {unitPrice}
                  </p>
                )
              })()}
              {isCustomActive && (
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-amber-900 bg-amber-100 border border-amber-300 px-2 py-0.5">
                  ✨ Includes Custom Name (+Rs {customPrice})
                </span>
              )}
            </div>

            {/* Pre-order / Presale Alert Box */}
            {(product.isPresale || product.isPreorder) && (
              <div className="mb-4 p-3 bg-amber-500/10 border border-amber-500/30 text-amber-900 rounded-none">
                <div className="flex items-center gap-1.5 font-bold text-[10px] sm:text-[11px] uppercase tracking-wider text-amber-800 mb-1">
                  <span>
                    ⏳{" "}
                    {product.isPresale
                      ? "EXCLUSIVE PRESALE OPEN"
                      : "PRE-ORDER WINDOW OPEN"}
                  </span>
                </div>
                <p className="text-[11px] text-amber-800/90 leading-relaxed">
                  {product.isPresale ? (
                    <>
                      Special Presale pricing at{" "}
                      <strong>Rs {product.price}</strong>. Reserve your
                      handcrafted artisan piece now during the presale window.
                      Dispatches commence once production batch completes.
                    </>
                  ) : (
                    <>
                      Orders strictly close{" "}
                      <strong>
                        {product.preorderDeadline || "Sunday evening"}
                      </strong>
                      . Secure yours now. Dispatches begin once the batch window
                      closes.
                    </>
                  )}
                </p>
              </div>
            )}

            {/* Description */}
            <p className="text-xs text-[#6b7280] leading-relaxed mb-5 whitespace-pre-line">
              {product.description}
            </p>

            {/* Configurable Price Options / Tiers */}
            {hasPriceOptions && (
              <div className="mb-5">
                <div className="flex items-center justify-between mb-2">
                  <label className="text-[10px] font-bold tracking-widest uppercase text-[#6b7280]">
                    Select Price Tier
                  </label>
                  {selectedPriceOption && selectedPriceOption.active && (
                    <span className="text-[10px] font-bold text-[#4a5c2d]">
                      {selectedPriceOption.label || "Selected Option"}: Rs{" "}
                      {selectedPriceOption.price}
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {priceOptions.map((opt, idx) => {
                    const optKey =
                      opt.id || `${opt.label || "tier"}-${opt.price}-${idx}`
                    const isSelected = selectedPriceOption
                      ? (opt.id && selectedPriceOption.id === opt.id) ||
                        (selectedPriceOption.label === opt.label &&
                          selectedPriceOption.price === opt.price)
                      : false
                    const isActive = opt.active

                    if (!isActive) {
                      return (
                        <div
                          key={optKey}
                          className="p-2.5 border border-dashed border-[#d1d5db] bg-[#f3f4f6]/70 opacity-40 cursor-not-allowed select-none flex items-center justify-between"
                          title="This price tier is currently unavailable"
                        >
                          <div>
                            <span className="text-xs font-bold text-[#6b7280] line-through block">
                              {opt.label || `Option ${idx + 1}`}
                            </span>
                            <span className="text-[10px] text-[#9ca3af] line-through">
                              Rs {opt.price}
                            </span>
                          </div>
                          <span className="text-[9px] font-black tracking-widest uppercase bg-neutral-200 text-neutral-600 px-1.5 py-0.5 border border-neutral-300">
                            UNAVAILABLE
                          </span>
                        </div>
                      )
                    }

                    return (
                      <button
                        key={optKey}
                        type="button"
                        onClick={() =>
                          setSelectedPriceOptionId(opt.id || optKey)
                        }
                        className={`p-2.5 text-left border transition-all cursor-pointer flex items-center justify-between ${
                          isSelected
                            ? "bg-[#1a1a1a] text-white border-[#1a1a1a] shadow-xs"
                            : "border-[#e5e1d8] bg-white text-[#1a1a1a] hover:border-[#1a1a1a]"
                        }`}
                      >
                        <div>
                          <span className="text-xs font-bold block">
                            {opt.label || `Option ${idx + 1}`}
                          </span>
                          <span
                            className={`text-[11px] font-extrabold ${
                              isSelected ? "text-amber-300" : "text-[#4a5c2d]"
                            }`}
                          >
                            Rs {opt.price}
                          </span>
                        </div>
                        {isSelected && (
                          <span className="text-[9px] font-bold tracking-widest uppercase bg-white/20 text-white px-1.5 py-0.5">
                            SELECTED
                          </span>
                        )}
                      </button>
                    )
                  })}
                </div>
              </div>
            )}

            {/* Size Selector */}
            {product.sizes && product.sizes.length > 0 && (
              <div className="mb-5">
                <div className="flex items-center justify-between mb-2">
                  <label className="text-[10px] font-bold tracking-widest uppercase text-[#6b7280]">
                    Select Size
                  </label>
                  {currentSize && (
                    <span className="text-[10px] font-bold text-[#4a5c2d] uppercase">
                      Chosen: {currentSize}
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  {product.sizes.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setSelectedSize(s)}
                      className={`min-w-[42px] px-3 py-1.5 text-xs font-bold border transition-colors cursor-pointer text-center ${
                        currentSize === s
                          ? "bg-[#1a1a1a] text-white border-[#1a1a1a] shadow-xs"
                          : "border-[#e5e1d8] text-[#1a1a1a] hover:border-[#1a1a1a] bg-white"
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Custom Name Personalization Option */}
            {product.allowCustomName && (
              <div className="mb-5 p-3.5 bg-gradient-to-br from-amber-500/10 via-[#4a5c2d]/5 to-transparent border border-[#4a5c2d]/30">
                <div className="flex items-center justify-between gap-2">
                  <label className="flex items-center gap-2.5 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={isCustomizing}
                      onChange={(e) => {
                        const checked = e.target.checked
                        setIsCustomizing(checked)
                        if (checked) {
                          const backIdx = gallery.findIndex((g) =>
                            g.label.toLowerCase().includes("back"),
                          )
                          if (backIdx !== -1) setActiveImageIdx(backIdx)
                        }
                      }}
                      className="w-4 h-4 accent-[#4a5c2d] cursor-pointer rounded-xs"
                    />
                    <div>
                      <span className="text-xs font-black uppercase tracking-wider text-[#1a1a1a] flex items-center gap-1.5">
                        <span>✨ Add Custom Name Print</span>
                        <span className="text-[#4a5c2d]">
                          (+Rs {customPrice})
                        </span>
                      </span>
                      <p className="text-[10px] text-[#6b7280]">
                        Get your personalized name printed on the back above
                        &apos;02&apos;
                      </p>
                    </div>
                  </label>
                  <span className="text-[9px] font-extrabold uppercase tracking-wider px-2 py-0.5 bg-[#4a5c2d] text-white shrink-0">
                    POPULAR
                  </span>
                </div>

                {isCustomizing && (
                  <div className="mt-3 pt-3 border-t border-[#4a5c2d]/20 space-y-2.5 animate-fade-in">
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-[10px] font-extrabold uppercase tracking-wider text-[#1a1a1a]">
                          Custom Name (Max 12 Letters)
                        </label>
                        <span className="text-[10px] font-mono font-bold text-[#6b7280]">
                          {customName.length}/12
                        </span>
                      </div>
                      <input
                        type="text"
                        maxLength={12}
                        value={customName}
                        onChange={(e) =>
                          setCustomName(
                            e.target.value
                              .toUpperCase()
                              .replace(/[^A-Z0-9 .'-]/g, ""),
                          )
                        }
                        placeholder="ENTER NAME (E.G. MUPESA)"
                        className="w-full px-3 py-2 bg-white border border-[#4a5c2d]/40 focus:border-[#4a5c2d] focus:ring-1 focus:ring-[#4a5c2d] outline-hidden text-xs sm:text-sm font-black uppercase tracking-widest text-[#1a1a1a] placeholder:text-gray-400 placeholder:font-normal"
                        autoFocus
                      />
                      {isCustomRequiredButEmpty && (
                        <p className="text-[10px] text-amber-700 font-bold mt-1">
                          ⚠️ Please enter the name you want on the jersey to
                          continue.
                        </p>
                      )}
                    </div>

                    {/* Live Back Print Visual Card */}
                    <div
                      onClick={() => {
                        const backIdx = gallery.findIndex((g) =>
                          g.label.toLowerCase().includes("back"),
                        )
                        if (backIdx !== -1) setActiveImageIdx(backIdx)
                      }}
                      className="bg-[#142610] p-3 border border-[#4a5c2d] text-center relative overflow-hidden shadow-inner cursor-pointer group"
                      title="Click to view Back of Jersey in image slider"
                    >
                      <div className="flex items-center justify-between text-[8px] font-bold uppercase tracking-wider text-[#f5f2ec]/60 mb-1">
                        <span>Official Back Print Preview</span>
                        <span className="group-hover:text-white transition-colors underline">
                          View Jersey Back ↗
                        </span>
                      </div>
                      <p className="text-[10px] font-black uppercase tracking-[0.25em] text-[#d4af37]">
                        ZIMBABWE
                      </p>
                      <div className="py-1 px-3 my-1 inline-block border border-dashed border-[#d4af37]/60 bg-black/40 min-w-[130px]">
                        <p className="font-display font-black text-sm sm:text-base uppercase tracking-widest text-white drop-shadow-xs">
                          {customName.trim()
                            ? customName.trim().toUpperCase()
                            : "YOUR NAME"}
                        </p>
                      </div>
                      <p className="font-display text-2xl font-black text-[#d4af37] leading-none mt-0.5 drop-shadow-xs">
                        02
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Action Row */}
          <div className="pt-4 border-t border-[#e5e1d8]">
            <div className="flex items-center gap-3 mb-4">
              <span className="text-[10px] font-bold tracking-widest uppercase text-[#6b7280]">
                Qty
              </span>
              <div className="flex items-center border border-[#e5e1d8] bg-white">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="w-8 h-8 flex items-center justify-center font-bold text-xs hover:bg-[#f5f2ec] cursor-pointer"
                >
                  -
                </button>
                <span className="w-8 text-center text-xs font-bold">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => q + 1)}
                  className="w-8 h-8 flex items-center justify-center font-bold text-xs hover:bg-[#f5f2ec] cursor-pointer"
                >
                  +
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={handleAdd}
              disabled={
                product.stock <= 0 ||
                isCustomRequiredButEmpty ||
                isPriceOptionUnavailable
              }
              className={`w-full py-3.5 text-[#f5f2ec] text-[11px] font-bold tracking-widest uppercase disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer shadow-md ${
                product.isPresale || product.isPreorder
                  ? "bg-[#4a5c2d] hover:bg-[#5a7038]"
                  : "bg-[#1a1a1a] hover:bg-black"
              }`}
            >
              {isCustomRequiredButEmpty
                ? "ENTER CUSTOM NAME TO PROCEED"
                : isPriceOptionUnavailable
                  ? "PRICE OPTION UNAVAILABLE"
                  : product.isPresale
                    ? `SECURE PRESALE (Rs ${(unitPrice * quantity).toFixed(0)})`
                    : product.isPreorder
                      ? `PRE-ORDER NOW (Rs ${(unitPrice * quantity).toFixed(0)})${
                          isCustomActive ? " · CUSTOM" : ""
                        }`
                      : `ADD TO BAG (Rs ${(unitPrice * quantity).toFixed(0)})`}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
