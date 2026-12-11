import React, { useState } from 'react'
import { motion } from 'framer-motion'
import { useNavigate } from '@tanstack/react-router'
import { ArrowUpRight, ShieldCheck, Sparkles } from 'lucide-react'

interface GetInTouchBannerProps {
  headline?: string
  description?: string
  primaryLabel?: string
  primaryHref?: string
}

export const GetInTouchBanner: React.FC<GetInTouchBannerProps> = ({
  headline = "Let's build what's next for your business.",
  description = 'Whether you want to modernize existing software, launch a new digital product, or put practical AI to work across your operations, our team is ready to help.',
  primaryLabel = 'Start a Conversation',
}) => {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const clean = email.trim()
    void navigate({
      to: '/contact',
      search: { service: '', email: clean },
      hash: 'contact',
    })
  }

  return (
    <section id="get-in-touch" className="w-full bg-paper px-4 md:px-8 py-12 md:py-16">
      <motion.div
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.1 }}
        transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
        className="relative mx-auto max-w-7xl overflow-hidden rounded-3xl md:rounded-[36px] bg-[#0A1628] dark:bg-[#0B1526] border border-transparent dark:border-white/15 px-6 py-12 md:px-14 md:py-16 text-white shadow-xl"
      >
        {/* Harmonic Multi-Path Sine Wave Backdrop matching original design */}
        <svg
          aria-hidden="true"
          viewBox="0 0 1200 300"
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[85%] w-full opacity-40 [mask-image:linear-gradient(to_bottom,transparent,black_40%)]"
        >
          <path
            d="M0 40 L100 55 L200 55 L300 40 L400 24 L500 24 L600 40 L700 55 L800 55 L900 40 L1000 24 L1100 24 L1200 40"
            fill="none"
            stroke="white"
            strokeOpacity="0.12"
            strokeWidth="1.2"
            vectorEffect="non-scaling-stroke"
          />
          <path
            d="M0 80 L100 100 L200 90 L300 70 L400 50 L500 60 L600 80 L700 100 L800 90 L900 70 L1000 50 L1100 60 L1200 80"
            fill="none"
            stroke="white"
            strokeOpacity="0.15"
            strokeWidth="1.2"
            vectorEffect="non-scaling-stroke"
          />
          <path
            d="M0 130 L100 145 L200 120 L300 95 L400 85 L500 110 L600 130 L700 145 L800 120 L900 95 L1000 85 L1100 110 L1200 130"
            fill="none"
            stroke="white"
            strokeOpacity="0.18"
            strokeWidth="1.2"
            vectorEffect="non-scaling-stroke"
          />
          <path
            d="M0 180 L100 190 L200 160 L300 140 L400 130 L500 160 L600 180 L700 190 L800 160 L900 140 L1000 130 L1100 160 L1200 180"
            fill="none"
            stroke="white"
            strokeOpacity="0.2"
            strokeWidth="1.2"
            vectorEffect="non-scaling-stroke"
          />
        </svg>

        <div className="relative z-10 grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-xs font-semibold text-sky-400 font-inter-tight border border-white/15">
              <Sparkles className="size-3.5 text-sky-400" aria-hidden="true" />
              <span>Start Your Next Project</span>
            </div>

            <h2 className="font-bricolage text-3xl sm:text-5xl lg:text-[3.35rem] font-semibold leading-[1.03] tracking-[-0.03em] text-white">
              {headline.includes("what's next") ? (
                <>
                  Let’s shape{' '}
                  <span className="font-editorial italic font-normal text-[#38bdf8]">
                    what’s next
                  </span>{' '}
                  for your business.
                </>
              ) : (
                headline
              )}
            </h2>

            <p className="max-w-xl font-inter-tight text-sm sm:text-base text-white/75 leading-relaxed">
              {description}
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-white/60 font-inter-tight">
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="size-3.5 text-emerald-400" aria-hidden="true" />
                Mutual Non-Disclosure (MNDA) Default
              </span>
            </div>
          </div>

          <div className="lg:col-span-5 font-inter-tight">
            <form
              onSubmit={handleSubmit}
              className="flex flex-col sm:flex-row gap-3 bg-white/[0.06] p-2 rounded-3xl sm:rounded-full border border-white/15 backdrop-blur-md"
            >
              <label htmlFor="banner-consult-email" className="sr-only">
                Work email for architectural consultation
              </label>
              <input
                id="banner-consult-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter work email for consultation"
                className="flex-1 bg-transparent px-4 py-3 text-base sm:text-sm text-white placeholder-white/75 rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[#38bdf8] min-w-0"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full bg-white text-[#0A1628] font-semibold text-sm hover:bg-sky-100 transition-all cursor-pointer shrink-0 shadow-sm"
              >
                <span>{primaryLabel}</span>
                <ArrowUpRight className="size-4 text-[#0A1628]" aria-hidden="true" />
              </button>
            </form>
            <p className="mt-3 text-[11px] text-slate-300 text-center lg:text-left px-2">
              Direct access to senior architects • Open cloud portable delivery
            </p>
          </div>
        </div>
      </motion.div>
    </section>
  )
}
