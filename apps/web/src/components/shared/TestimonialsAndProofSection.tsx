import React from 'react'
import { motion } from 'framer-motion'
import { Award, CheckCircle, Quote, Star } from 'lucide-react'
import type { TestimonialDto } from '@covision/shared'
import { anonymizePendingTestimonial } from '../../lib/credibility-governance'

interface TestimonialsAndProofSectionProps {
  testimonials: TestimonialDto[]
  publicMediaBaseUrl: string
}

export const TestimonialsAndProofSection: React.FC<TestimonialsAndProofSectionProps> = ({
  testimonials,
}) => {
  if (!testimonials || testimonials.length === 0) return null

  return (
    <section className="section-y bg-slate-50 relative overflow-hidden border-t border-ink-line font-inter-tight">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-100/70 border border-blue-200 text-xs font-bold uppercase tracking-wider text-[#0052cb] mb-4">
            <Award className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Anonymised Client Perspectives</span>
          </div>
          <h2 className="font-bricolage text-3xl sm:text-5xl font-bold text-[#0A1628] tracking-[-0.03em] leading-tight">
            Executive Perspectives &amp;{' '}
            <span className="font-editorial italic font-normal text-[#0052cb]">
              Delivery Trust
            </span>
          </h2>
          <p className="mt-4 text-base sm:text-lg text-slate-600">
            Representative feedback from technology and business leaders across financial services, commerce, and enterprise operations. Names are anonymised under NDA; direct client references are provided during qualified procurement reviews.
          </p>
        </div>

        <div className="mt-14 grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
          {testimonials.slice(0, 6).map((t, idx) => {
            const safe = anonymizePendingTestimonial(t)
            return (
              <motion.div
                key={t.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.4, delay: idx * 0.08 }}
                className="bg-white rounded-3xl p-7 stripe-card flex flex-col justify-between relative"
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-1 text-amber-400">
                      {[0, 1, 2, 3, 4].map((starIdx) => (
                        <Star
                          key={starIdx}
                          className="w-4 h-4 fill-amber-400 text-amber-400"
                          aria-hidden="true"
                        />
                      ))}
                    </div>
                    <Quote className="w-8 h-8 text-blue-100" aria-hidden="true" />
                  </div>

                  <blockquote className="font-editorial italic text-[15px] sm:text-base text-slate-700 leading-relaxed">
                    &ldquo;{safe.quote}&rdquo;
                  </blockquote>
                </div>

                <div className="mt-6 pt-5 border-t border-slate-100 flex items-center gap-3">
                  <div className="w-11 h-11 rounded-full bg-blue-50 border-2 border-[#0052cb] text-[#0052cb] font-bricolage text-xs font-bold flex items-center justify-center shrink-0">
                    {safe.initials}
                  </div>
                  <div>
                    <div className="text-xs font-bold text-slate-900 flex items-center gap-1">
                      <span>{safe.authorLabel}</span>
                      <CheckCircle className="w-3.5 h-3.5 text-[#0052cb]" aria-hidden="true" />
                    </div>
                    <div className="text-[11px] font-semibold text-[#0052cb]">
                      {safe.roleLabel}
                    </div>
                    <div className="text-[10px] text-slate-500">{safe.sectorLabel}</div>
                  </div>
                </div>
              </motion.div>
            )
          })}
        </div>

        {/* Contractual Delivery Commitments Banner */}
        <div className="mt-16 bg-white rounded-2xl stripe-card p-2 sm:p-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 lg:divide-x lg:divide-dashed divide-slate-200 text-center">
          <div className="p-5">
            <div className="text-2xl font-black text-[#0052cb]">Client-Owned</div>
            <div className="text-xs font-bold text-slate-800 mt-1">Full Ownership</div>
            <div className="text-[11px] text-[#425466] mt-0.5">
              Source code and IP ownership agreed in your written SOW
            </div>
          </div>
          <div className="p-5">
            <div className="text-2xl font-black text-[#0052cb]">Protected</div>
            <div className="text-xs font-bold text-slate-800 mt-1">Built-In Security</div>
            <div className="text-[11px] text-[#425466] mt-0.5">
              Privacy and data protection by design
            </div>
          </div>
          <div className="p-5">
            <div className="text-2xl font-black text-[#0052cb]">Confidential</div>
            <div className="text-xs font-bold text-slate-800 mt-1">NDA From Day One</div>
            <div className="text-[11px] text-[#425466] mt-0.5">
              Your ideas and business data stay private
            </div>
          </div>
          <div className="p-5">
            <div className="text-2xl font-black text-[#0052cb]">Flexible</div>
            <div className="text-xs font-bold text-slate-800 mt-1">No Vendor Lock-In</div>
            <div className="text-[11px] text-[#425466] mt-0.5">
              Built on open standards you fully control
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
