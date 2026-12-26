import React from 'react'
import { ArrowRight } from 'lucide-react'

const Saleban = () => {
  const scrollToCatalog = () => {
    document.getElementById('catalog-section')?.scrollIntoView({
      behavior: 'smooth',
    })
  }

  return (
    <section className="relative w-full min-h-[280px] md:min-h-[360px] rounded-2xl overflow-hidden bg-zinc-950 border border-zinc-200 flex items-center">
      {/* Background Image */}
      <img
        src="/saleban.png"
        alt="Winter Sale Banner"
        className="absolute inset-0 w-full h-full object-cover object-center"
      />

      {/* Gradient Overlay for Crisp Contrast */}
      <div className="absolute inset-0 bg-gradient-to-r from-zinc-950/90 via-zinc-950/60 to-zinc-950/15" />

      {/* Content */}
      <div className="relative z-10 px-6 sm:px-10 md:px-14 py-10 max-w-xl flex flex-col items-start gap-4">
        <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-widest bg-purple-700 text-white">
          Limited Time Offer
        </span>

        <h2 className="text-3xl sm:text-4xl md:text-5xl font-serif font-medium tracking-tight text-white leading-[1.1]">
          Winter Sale <br />
          <span className="text-purple-300">Up to 50% Off</span>
        </h2>

        <p className="text-sm sm:text-base text-zinc-200 leading-relaxed">
          Save big across all products while stocks last.
        </p>

        <button
          type="button"
          onClick={scrollToCatalog}
          className="group mt-1 inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white text-zinc-950 hover:bg-purple-700 hover:text-white text-xs sm:text-sm font-semibold transition-all cursor-pointer"
        >
          <span>Shop the Sale</span>
          <ArrowRight
            size={16}
            className="transition-transform group-hover:translate-x-1"
          />
        </button>
      </div>
    </section>
  )
}

export default Saleban