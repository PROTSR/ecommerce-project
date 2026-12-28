import React from 'react'
import { ArrowRight, Award, HeartHandshake, Leaf, ShieldCheck, Sparkles } from 'lucide-react'
import { motion } from 'framer-motion'
import { useNavigate } from 'react-router-dom'
// import Footer from './Footer'
import Footer from '../homePage/Footer'

const BRAND_NAME = 'Your Brand' // replace with your store name

const VALUES = [
  {
    icon: Award,
    title: 'Quality Craftsmanship',
    description:
      'Every piece is selected for durable stitching, reliable fit, and finishes that hold up season after season.',
  },
  {
    icon: Leaf,
    title: 'Premium Fabrics',
    description:
      'Breathable everyday cottons, refined weaves, and comfortable blends designed to feel as good as they look.',
  },
  {
    icon: ShieldCheck,
    title: 'Honest Value',
    description:
      'Thoughtfully priced essentials and statement pieces without unnecessary markups or compromise on feel.',
  },
  {
    icon: HeartHandshake,
    title: 'Customer First',
    description:
      'Fast dispatch, responsive support, and a smooth shopping experience from browse to doorstep.',
  },
]

const PILLARS = [
  { label: 'Curated Collections', value: 'Seasonal' },
  { label: 'Core Focus', value: 'Comfort & Fit' },
  { label: 'Style Range', value: 'Basics to Formal' },
  { label: 'Dispatch', value: 'Fast & Tracked' },
]

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.65, ease: [0.22, 1, 0.36, 1] },
  },
}

const About = () => {
  const navigate = useNavigate()

  return (
    <main className="w-full bg-zinc-50 text-zinc-950 font-sans">
      {/* 1. Editorial Hero */}
      <section className="relative w-full overflow-hidden bg-zinc-950 text-white">
        <div className="absolute -top-24 -left-24 w-96 h-96 rounded-full bg-purple-700/35 blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 right-0 w-80 h-80 rounded-full bg-amber-400/15 blur-3xl pointer-events-none" />

        <div className="relative z-10 max-w-7xl mx-auto px-6 md:px-12 py-24 md:py-32">
          <motion.div
            initial="hidden"
            animate="visible"
            variants={fadeUp}
            className="max-w-2xl flex flex-col items-start gap-5"
          >
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-semibold uppercase tracking-widest bg-white/10 text-purple-200 backdrop-blur-md border border-white/20">
              <Sparkles size={13} className="text-amber-300" />
              <span>Our Story</span>
            </span>

            <h1 className="text-4xl sm:text-5xl md:text-6xl font-serif font-medium tracking-tight leading-[1.08]">
              Crafted for Everyday <br />
              <span className="italic text-transparent bg-clip-text bg-gradient-to-r from-purple-300 via-fuchsia-200 to-amber-200">
                Confidence & Freedom
              </span>
            </h1>

            <p className="text-base md:text-lg text-zinc-300 max-w-xl leading-relaxed">
              {BRAND_NAME} brings together timeless essentials, tailored silhouettes, and
              modern statement pieces built for real wardrobes.
            </p>
          </motion.div>
        </div>
      </section>

      {/* 2. Brand Story Split Section */}
      <section className="max-w-7xl mx-auto px-6 md:px-12 py-16 md:py-24 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-center">
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.2 }}
          variants={fadeUp}
          className="lg:col-span-5"
        >
          <div className="relative rounded-2xl overflow-hidden bg-zinc-200 border border-zinc-200 aspect-[4/5] shadow-sm">
            <img
              src="/img3.jpg"
              alt="About our collection"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-zinc-950/60 via-transparent to-transparent" />
            <div className="absolute bottom-5 left-5 right-5 text-white">
              <p className="text-[11px] font-semibold uppercase tracking-widest text-amber-300">
                Philosophy
              </p>
              <p className="font-serif text-xl mt-0.5">
                Effortless style, without the noise.
              </p>
            </div>
          </div>
        </motion.div>

        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.2 }}
          variants={fadeUp}
          className="lg:col-span-7 flex flex-col items-start gap-5"
        >
          <span className="text-xs font-semibold uppercase tracking-wider text-purple-700">
            Who We Are
          </span>
          <h2 className="text-3xl md:text-4xl font-serif tracking-tight text-zinc-950 leading-tight">
            Designed around how you actually dress.
          </h2>
          <p className="text-sm md:text-base text-zinc-600 leading-relaxed">
            Great clothing shouldn&apos;t feel complicated. We started {BRAND_NAME} with a
            simple goal: curate versatile pieces across casual basics, tailored formalwear,
            and standout seasonal drops that mix easily and last beyond a single trend.
          </p>
          <p className="text-sm md:text-base text-zinc-600 leading-relaxed">
            From selecting dependable fabrics to checking sizing, colors, and finishing
            details, every product in our catalog is chosen to deliver comfort, sharp
            structure, and everyday wearability.
          </p>

          <button
            type="button"
            onClick={() => navigate('/')}
            className="group mt-2 inline-flex items-center gap-2 px-6 py-3 rounded-full bg-zinc-950 hover:bg-purple-700 text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            <span>Explore Collection</span>
            <ArrowRight
              size={16}
              className="transition-transform duration-300 group-hover:translate-x-1"
            />
          </button>
        </motion.div>
      </section>

      {/* 3. Pillars Strip */}
      <section className="w-full bg-zinc-950 text-white border-y border-white/10">
        <div className="max-w-7xl mx-auto px-6 md:px-12 py-12 grid grid-cols-2 lg:grid-cols-4 gap-8">
          {PILLARS.map((item) => (
            <div key={item.label} className="flex flex-col gap-1">
              <span className="font-serif text-2xl md:text-3xl text-amber-300">
                {item.value}
              </span>
              <span className="text-xs font-semibold uppercase tracking-widest text-zinc-400">
                {item.label}
              </span>
            </div>
          ))}
        </div>
      </section>

      {/* 4. Core Values */}
      <section className="max-w-7xl mx-auto px-6 md:px-12 py-16 md:py-24">
        <div className="text-center max-w-xl mx-auto mb-12">
          <span className="text-xs font-semibold uppercase tracking-wider text-purple-700">
            What We Stand For
          </span>
          <h2 className="text-3xl md:text-4xl font-serif tracking-tight text-zinc-950 mt-1">
            Built on Simple Principles
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {VALUES.map(({ icon: Icon, title, description }, idx) => (
            <motion.div
              key={title}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.5, delay: idx * 0.08 }}
              className="rounded-2xl border border-zinc-200 bg-white p-6 flex flex-col gap-3 hover:border-purple-700/60 transition-colors"
            >
              <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-700 flex items-center justify-center">
                <Icon size={20} />
              </div>
              <h3 className="font-serif text-xl text-zinc-950">{title}</h3>
              <p className="text-sm text-zinc-600 leading-relaxed">{description}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* 5. Call to Action */}
      <section className="max-w-7xl mx-auto px-6 md:px-12 pb-20">
        <div className="relative overflow-hidden rounded-3xl bg-zinc-950 text-white px-8 py-14 md:px-16 md:py-16 flex flex-col md:flex-row md:items-center justify-between gap-8">
          <div className="absolute -top-16 right-10 w-64 h-64 rounded-full bg-purple-700/40 blur-3xl pointer-events-none" />

          <div className="relative z-10 max-w-xl">
            <span className="text-xs font-semibold uppercase tracking-widest text-amber-300">
              Ready to Upgrade Your Wardrobe?
            </span>
            <h2 className="text-3xl md:text-4xl font-serif mt-2 leading-tight">
              Discover our latest arrivals and essentials.
            </h2>
          </div>

          <button
            type="button"
            onClick={() => navigate('/')}
            className="relative z-10 group inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-full bg-purple-700 hover:bg-purple-600 text-white text-sm font-semibold transition-colors cursor-pointer shrink-0 self-start md:self-auto"
          >
            <span>Shop Now</span>
            <ArrowRight
              size={18}
              className="transition-transform duration-300 group-hover:translate-x-1"
            />
          </button>
        </div>
      </section>

      <Footer />
    </main>
  )
}

export default About