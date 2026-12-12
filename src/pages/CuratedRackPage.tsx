import React, { useState, useMemo, useEffect, useRef } from "react"
import { Link } from "@/router"
import { useStore } from "@/store/StoreContext"
import { Product, curatedRackCollection } from "@/store/seedData"
import ProductModal from "@/components/ProductModal"

type SortOption = "featured" | "price-asc" | "price-desc"

export default function CuratedRackPage() {
  const { products, settings } = useStore()
  const collectionName =
    settings.curatedRackName?.trim() || curatedRackCollection.name
  const collectionTagline =
    settings.curatedRackTagline?.trim() || curatedRackCollection.tagline
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null)
  const [activeTag, setActiveTag] = useState<string>("All")
  const [searchQuery, setSearchQuery] = useState<string>("")
  const [sortBy, setSortBy] = useState<SortOption>("featured")
  const [showFilters, setShowFilters] = useState<boolean>(true)
  const lastScrollYRef = useRef<number>(0)

  useEffect(() => {
    const onScroll = () => {
      const currentY = window.scrollY
      if (currentY < 160) {
        setShowFilters(true)
        lastScrollYRef.current = currentY
        return
      }
      const delta = currentY - lastScrollYRef.current
      if (Math.abs(delta) < 8) return
      setShowFilters(delta < 0)
      lastScrollYRef.current = currentY
    }

    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  const liveSelectedProduct = useMemo(() => {
    if (!selectedProduct) return null
    return products.find((p) => p.id === selectedProduct.id) || selectedProduct
  }, [products, selectedProduct])

  const rackProducts = useMemo(() => {
    return products.filter(
      (p) =>
        !p.hidden &&
        (p.collectionId === "curated-rack" ||
          curatedRackCollection.productIds.includes(p.id) ||
          p.id.startsWith("prod-rack-")),
    )
  }, [products])

  const availableTags = useMemo(() => {
    const tags = new Set<string>()
    rackProducts.forEach((p) => {
      if (p.tag) tags.add(p.tag)
    })
    return ["All", ...Array.from(tags)]
  }, [rackProducts])

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    const list = rackProducts.filter((p) => {
      const matchesTag = activeTag === "All" || p.tag === activeTag
      const matchesSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        (p.tag && p.tag.toLowerCase().includes(q)) ||
        (p.badge && p.badge.toLowerCase().includes(q))
      return matchesTag && matchesSearch
    })

    if (sortBy === "price-asc") {
      return [...list].sort((a, b) => a.price - b.price)
    }
    if (sortBy === "price-desc") {
      return [...list].sort((a, b) => b.price - a.price)
    }
    return list
  }, [rackProducts, activeTag, searchQuery, sortBy])

  const minPrice = useMemo(() => {
    if (rackProducts.length === 0) return curatedRackCollection.priceRange.min
    return Math.min(...rackProducts.map((p) => p.price))
  }, [rackProducts])

  const maxPrice = useMemo(() => {
    if (rackProducts.length === 0) return curatedRackCollection.priceRange.max
    return Math.max(...rackProducts.map((p) => p.price))
  }, [rackProducts])

  return (
    <main className="min-h-screen bg-[#f5f2ec] text-[#1a1a1a]">
      {/* ===================== EDITORIAL MASTHEAD ===================== */}
      <section className="bg-[#111827] text-[#f5f2ec] border-b border-[#374151] pt-10 pb-14 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
        <div
          className="absolute inset-0 opacity-10 bg-cover bg-center pointer-events-none"
          style={{
            backgroundImage: `url('${curatedRackCollection.heroImage}')`,
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-[#111827]/75 to-[#111827] pointer-events-none" />

        <div className="max-w-6xl mx-auto relative z-10">
          <div className="flex items-center justify-between gap-4 mb-7">
            <Link
              to="/shop"
              className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#86a84e] hover:text-white transition-colors"
            >
              <span>←</span>
              <span>Back to Shop</span>
            </Link>

            <div className="inline-flex items-center gap-2 bg-[#1f2937] border border-[#374151] px-3 py-1 text-[10px] font-mono uppercase tracking-widest text-[#86a84e]">
              <span className="w-2 h-2 rounded-full bg-[#86a84e] animate-pulse" />
              <span>CURATED SELECTS // BATCH 01</span>
            </div>
          </div>

          <div className="max-w-3xl">
            <p className="text-[11px] font-semibold tracking-[0.35em] uppercase text-[#86a84e] mb-2">
              Non-Zimthreads Curated Imports
            </p>
            <h1 className="font-display text-4xl sm:text-6xl font-extrabold uppercase leading-[0.94] text-white tracking-wide">
              {collectionName}
            </h1>
            <p className="font-display text-base sm:text-xl font-bold uppercase text-[#9ca3af] mt-2.5 tracking-wider">
              {collectionTagline}
            </p>
            <p className="mt-4 text-sm sm:text-base text-[#d1d5db] leading-relaxed max-w-2xl">
              {curatedRackCollection.description}
            </p>

            <div className="flex flex-wrap items-center gap-3 mt-7 pt-5 border-t border-[#374151] text-[11px] font-mono uppercase">
              <span className="bg-[#1f2937] px-3.5 py-1.5 border border-[#374151] text-white">
                {rackProducts.length} Curated Pieces
              </span>
              <span className="bg-[#1f2937] px-3.5 py-1.5 border border-[#374151] text-[#86a84e] font-bold">
                From Rs {minPrice} — Rs {maxPrice}
              </span>
              <span className="bg-[#1f2937] px-3.5 py-1.5 border border-[#374151] text-white">
                Curated Third-Party Rack
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* ===================== FILTER & SCROLL TOOLBAR ===================== */}
      <section
        className={`sticky top-16 z-20 bg-[#f5f2ec]/95 backdrop-blur-sm border-b border-[#e5e1d8] transition-all duration-300 ease-out will-change-transform ${
          showFilters
            ? "translate-y-0 opacity-100"
            : "-translate-y-full opacity-0 pointer-events-none"
        }`}
      >
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {availableTags.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => setActiveTag(tag)}
                className={`px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider border transition-colors cursor-pointer ${
                  activeTag === tag
                    ? "bg-[#1a1a1a] text-white border-[#1a1a1a]"
                    : "bg-white text-[#4b5563] border-[#e5e1d8] hover:border-[#4a5c2d] hover:text-[#1a1a1a]"
                }`}
              >
                {tag}
              </button>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search tees, washes, shirts..."
              className="w-full sm:w-56 bg-white border border-[#e5e1d8] px-3 py-1.5 text-xs text-[#1a1a1a] placeholder-[#9ca3af] focus:outline-none focus:border-[#4a5c2d]"
            />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              aria-label="Sort curated rack items"
              className="bg-white border border-[#e5e1d8] px-3 py-1.5 text-xs font-semibold text-[#1a1a1a] focus:outline-none focus:border-[#4a5c2d] cursor-pointer"
            >
              <option value="featured">Sort: Featured</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
            </select>
          </div>
        </div>
      </section>

      {/* ===================== CURATED RACK GRID ===================== */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
        {filteredProducts.length === 0 ? (
          <div className="text-center py-16 bg-white border border-[#e5e1d8]">
            <p className="font-display text-lg font-bold uppercase text-[#1a1a1a] mb-1">
              No Matching Pieces Found
            </p>
            <p className="text-xs text-[#6b7280] mb-4">
              Try clearing your filter or search query to browse the full rack.
            </p>
            <button
              type="button"
              onClick={() => {
                setActiveTag("All")
                setSearchQuery("")
              }}
              className="px-4 py-2 bg-[#1a1a1a] text-white text-xs font-bold uppercase tracking-widest hover:bg-[#4a5c2d] transition-colors cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-7">
            {filteredProducts.map((p, index) => {
              const pieceNumber = String(index + 1).padStart(2, "0")
              const hasBackView = Boolean(p.images && p.images.length > 1)
              const isSoldOut = p.stock <= 0

              return (
                <article
                  key={p.id}
                  onClick={() => setSelectedProduct(p)}
                  className="group bg-white border border-[#e5e1d8] overflow-hidden hover:border-[#4a5c2d] hover:shadow-lg transition-all duration-300 flex flex-col justify-between cursor-pointer"
                >
                  <div>
                    {/* 4:5 Portrait Mannequin Showcase */}
                    <div className="aspect-[4/5] bg-[#1a1a1a] overflow-hidden relative">
                      {hasBackView ? (
                        <>
                          <img
                            src={p.images![0]}
                            alt={p.alt || p.name}
                            loading="lazy"
                            className="w-full h-full object-cover object-center transition-opacity duration-500 group-hover:opacity-0"
                          />
                          <img
                            src={p.images![1]}
                            alt={`${p.name} Back View`}
                            loading="lazy"
                            className="w-full h-full object-cover object-center absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-500 scale-105"
                          />
                        </>
                      ) : (
                        <img
                          src={p.img}
                          alt={p.alt || p.name}
                          loading="lazy"
                          className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-700"
                        />
                      )}

                      {/* Top Left Badge (desktop only) */}
                      {p.badge && (
                        <span className="hidden sm:inline-block absolute top-2.5 left-2.5 bg-[#111827]/90 text-[#86a84e] border border-[#86a84e]/40 text-[9px] font-extrabold uppercase tracking-widest px-2 py-0.5 z-10">
                          {p.badge}
                        </span>
                      )}

                      {/* Top Right Piece Index (desktop only) */}
                      <span className="hidden sm:inline-block absolute top-2.5 right-2.5 bg-white/90 text-[#1a1a1a] text-[9px] font-mono font-bold px-2 py-0.5 z-10">
                        #{pieceNumber}
                      </span>

                      {/* Bottom Left Front/Back Indicator (kept on mobile & desktop) */}
                      {hasBackView && (
                        <span className="absolute bottom-2.5 left-2.5 bg-black/75 text-white text-[9px] font-mono uppercase tracking-wider px-2.5 py-1 z-10">
                          Front / Back
                        </span>
                      )}

                      {/* Bottom Right Stock Notice (desktop only; hidden on mobile) */}
                      {isSoldOut ? (
                        <span className="hidden sm:inline-block absolute bottom-2.5 right-2.5 bg-red-600 text-white text-[9px] font-bold uppercase px-2 py-0.5 z-10">
                          Sold Out
                        </span>
                      ) : p.stock === 1 ? (
                        <span className="hidden sm:inline-block absolute bottom-2.5 right-2.5 bg-amber-600 text-white text-[9px] font-bold uppercase px-2 py-0.5 z-10">
                          1-of-1 Piece
                        </span>
                      ) : p.stock <= 4 ? (
                        <span className="hidden sm:inline-block absolute bottom-2.5 right-2.5 bg-amber-600 text-white text-[9px] font-bold uppercase px-2 py-0.5 z-10">
                          {p.stock} Left
                        </span>
                      ) : null}
                    </div>

                    {/* Card Details (desktop only; mobile shows only price below) */}
                    <div className="hidden sm:block p-5">
                      <div className="flex items-center justify-between gap-2 text-[10px] font-mono text-[#6b7280] uppercase tracking-wider mb-1">
                        <span>{p.tag || "Curated Select"}</span>
                        <span>
                          {isSoldOut ? "Out of Stock" : `${p.stock} in stock`}
                        </span>
                      </div>

                      <h2 className="font-display text-lg font-extrabold uppercase text-[#1a1a1a] leading-snug group-hover:text-[#4a5c2d] transition-colors line-clamp-2 mb-2">
                        {p.name}
                      </h2>

                      <p className="text-xs text-[#6b7280] line-clamp-2 leading-relaxed mb-3">
                        {p.description}
                      </p>

                      {/* Available Sizes Preview */}
                      {p.sizes && p.sizes.length > 0 && (
                        <div className="flex flex-wrap gap-1 mb-2">
                          {p.sizes.map((size) => (
                            <span
                              key={size}
                              className="px-1.5 py-0.5 bg-[#f5f2ec] border border-[#e5e1d8] text-[9px] font-mono font-bold text-[#1a1a1a] uppercase"
                            >
                              {size}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Price & Inspect CTA (mobile: price only; desktop: price + Inspect & Sizes button) */}
                  <div className="px-4 py-3 sm:px-5 sm:pb-5 sm:pt-2 sm:border-t sm:border-[#f5f2ec] flex items-center justify-between gap-2">
                    <div>
                      <span className="hidden sm:block text-[8px] font-mono uppercase text-[#9ca3af]">
                        Price
                      </span>
                      <span className="font-display text-lg sm:text-xl font-bold text-[#1a1a1a]">
                        Rs {p.price}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        setSelectedProduct(p)
                      }}
                      className="hidden sm:inline-block px-3 py-2 bg-[#1a1a1a] hover:bg-[#4a5c2d] text-white text-[10px] font-bold uppercase tracking-widest transition-colors cursor-pointer"
                    >
                      {isSoldOut ? "View Piece" : "Inspect & Sizes"}
                    </button>
                  </div>
                </article>
              )
            })}
          </div>
        )}
      </section>

      {/* ===================== FOOTER NOTE ===================== */}
      <section className="bg-white border-t border-[#e5e1d8] py-12 px-4 sm:px-6 text-center">
        <div className="max-w-2xl mx-auto">
          <p className="text-[10px] font-mono uppercase tracking-[0.25em] text-[#4a5c2d] font-bold mb-2">
            Curated Non-Zimthreads Rack
          </p>
          <p className="text-xs sm:text-sm text-[#6b7280] leading-relaxed mb-6">
            These garments are hand-picked third-party streetwear and vintage
            selects sold by Zimthreads Collective. Looking for our in-house
            custom-designed Zimthreads drops?
          </p>
          <Link
            to="/shop"
            className="inline-flex items-center gap-2 px-6 py-3 bg-[#1a1a1a] text-white text-xs font-bold uppercase tracking-widest hover:bg-[#4a5c2d] transition-colors"
          >
            <span>← Return to Zimthreads Shop</span>
          </Link>
        </div>
      </section>

      <ProductModal
        product={liveSelectedProduct}
        onClose={() => setSelectedProduct(null)}
      />
    </main>
  )
}
