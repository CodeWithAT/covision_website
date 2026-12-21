import React from 'react'
import { motion } from 'framer-motion'
import { Award } from 'lucide-react'
import type { TestimonialDto } from '@covision/shared'
import { anonymizePendingTestimonial } from '../../lib/credibility-governance'
import { getBalancedGridClass } from '../../lib/layout-grid'

interface TestimonialsAndProofSectionProps {
  testimonials: TestimonialDto[]
  publicMediaBaseUrl: string
}

export const TestimonialsAndProofSection: React.FC<TestimonialsAndProofSectionProps> = ({
  testimonials,
}) => {
  if (!testimonials || testimonials.length === 0) return null

  return (
    <section className="section-y bg-[#F8FAFC] dark:bg-[#0B132B] relative overflow-hidden border-t border-ink-line font-inter-tight">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="max-w-3xl space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 dark:bg-[#3A506B]/45 border border-blue-200 dark:border-[#3A506B]/85 text-xs font-mono font-bold uppercase tracking-wider text-[#0052cb] dark:text-slate-300">
            <Award className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Client Perspectives</span>
          </div>
          <h2 className="font-bricolage text-3xl sm:text-4xl lg:text-5xl font-bold text-[#0A1628] dark:text-white tracking-[-0.03em] leading-[1.08]">
            Executive Perspectives &amp;{' '}
            <span className="font-editorial italic font-normal text-[#0052cb] dark:text-[#7CD5C7]">
              Delivery Accountability
            </span>
          </h2>
          <p className="text-sm sm:text-base text-[#425466] dark:text-slate-300 leading-relaxed">
            Representative feedback from technology and business leaders across retail, financial services, and enterprise operations. Names are anonymised under NDA; verified references are shared during qualified procurement reviews.
          </p>
        </div>

        <div
          className={`mt-10 grid ${getBalancedGridClass(Math.min(testimonials.length, 6), 3)} ${
            testimonials.length === 1 ? 'max-w-2xl' : ''
          } gap-6`}
        >
          {testimonials.slice(0, 6).map((t, idx) => {
            const safe = anonymizePendingTestimonial(t)
            return (
              <motion.div
                key={t.id}
                initial={false}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.35, delay: idx * 0.05 }}
                className="bg-white dark:bg-[#1C2541] rounded-2xl p-6 stripe-card flex flex-col justify-between gap-6"
              >
                <div className="space-y-4">
                  <span className="inline-block rounded-full bg-[#F8FAFC] dark:bg-[#1C2541] border border-slate-200 dark:border-[#3A506B]/85 px-2.5 py-0.5 text-[0.6875rem] font-mono font-semibold text-slate-600 dark:text-slate-300">
                    {safe.sectorLabel}
                  </span>

                  <blockquote className="text-[0.9375rem] text-[#0A1628] dark:text-slate-100 leading-relaxed">
                    &ldquo;{safe.quote}&rdquo;
                  </blockquote>
                </div>

                <div className="pt-4 border-t border-slate-100 dark:border-[#3A506B]/65 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#F8FAFC] dark:bg-[#1C2541] border border-slate-200 dark:border-[#3A506B]/85 text-[#0052cb] dark:text-slate-200 font-bricolage text-xs font-bold flex items-center justify-center shrink-0">
                    {safe.initials}
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#0A1628] dark:text-white truncate">
                      {safe.authorLabel}
                    </div>
                    <div className="text-[0.6875rem] font-medium text-[#425466] dark:text-slate-300 truncate">
                      {safe.roleLabel}
                    </div>
                  </div>
                </div>
              </motion.div>
            )
          })}
        </div>

        {/* Contractual Delivery Commitments Bar */}
        <div className="mt-10 bg-white dark:bg-[#1C2541] rounded-2xl stripe-card p-2 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 lg:divide-x lg:divide-dashed divide-slate-200 dark:divide-[#3A506B]/80 text-center">
          <div className="p-4 sm:p-5">
            <div className="text-xl font-bold text-[#0052cb] dark:text-slate-200">Client-Owned</div>
            <div className="text-xs font-semibold text-slate-800 dark:text-white mt-1">Source Code &amp; IP</div>
            <div className="text-[0.6875rem] text-[#425466] dark:text-slate-300 mt-0.5">
              Ownership terms agreed clearly in your written SOW
            </div>
          </div>
          <div className="p-4 sm:p-5">
            <div className="text-xl font-bold text-[#0052cb] dark:text-slate-200">Privacy-First</div>
            <div className="text-xs font-semibold text-slate-800 dark:text-white mt-1">Built-In Security</div>
            <div className="text-[0.6875rem] text-[#425466] dark:text-slate-300 mt-0.5">
              Private data boundaries and encryption by design
            </div>
          </div>
          <div className="p-4 sm:p-5">
            <div className="text-xl font-bold text-[#0052cb] dark:text-slate-200">Confidential</div>
            <div className="text-xs font-semibold text-slate-800 dark:text-white mt-1">Mutual NDA Ready</div>
            <div className="text-[0.6875rem] text-[#425466] dark:text-slate-300 mt-0.5">
              Your ideas, architectures, and business data stay protected
            </div>
          </div>
          <div className="p-4 sm:p-5">
            <div className="text-xl font-bold text-[#0052cb] dark:text-slate-200">Portable</div>
            <div className="text-xs font-semibold text-slate-800 dark:text-white mt-1">No Vendor Lock-In</div>
            <div className="text-[0.6875rem] text-[#425466] dark:text-slate-300 mt-0.5">
              Open-standard codebases and cloud environments you control
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
