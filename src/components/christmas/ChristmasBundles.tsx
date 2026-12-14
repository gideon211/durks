"use client";

import type { CSSProperties } from "react";
import { MessageCircle, Phone, Globe, Truck, Snowflake, Star, Gift } from "lucide-react";
import {
  CHRISTMAS_PROMO,
  daysLeftToPreorder,
  formatCedis,
  getPromoPhase,
  preorderLink,
  type PromoBundle,
  type PromoPack,
  type PromoPhase,
} from "@/lib/christmasPromo";

type Props = {
  phase?: PromoPhase;
  daysLeft?: number;
};

function PriceCell({
  bundle,
  option,
  preordering,
}: {
  bundle: PromoBundle;
  option: PromoPack;
  preordering: boolean;
}) {
  const body = (
    <>
      <span className="text-[10px] font-bold uppercase tracking-wide text-neutral-charcoal/60">
        {option.size} × {option.count}
      </span>
      <s className="mt-1 block text-[11px] leading-none text-neutral-charcoal/40">{formatCedis(option.was)}</s>
      <span className="mt-0.5 block text-[9px] font-bold uppercase tracking-[0.12em] text-gold">Now</span>
      <span className="block text-[15px] font-extrabold leading-tight text-[#B3121B]">{formatCedis(option.price)}</span>
    </>
  );

  const base =
    "flex flex-col items-center justify-center rounded-xl border border-gold/25 bg-gold/[0.08] px-2 py-2 text-center transition-all duration-200";

  if (preordering) {
    return (
      <a
        href={preorderLink(bundle, option)}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Preorder ${bundle.name} ${option.size} × ${option.count} for ${formatCedis(option.price)}`}
        className={`${base} hover:-translate-y-0.5 hover:border-gold/60 hover:bg-gold/15 hover:shadow-md hover:shadow-black/10`}
      >
        {body}
      </a>
    );
  }

  return <div className={base}>{body}</div>;
}

function BundleCard({
  bundle,
  preordering,
  className = "",
  style,
}: {
  bundle: PromoBundle;
  preordering: boolean;
  className?: string;
  style?: CSSProperties;
}) {
  const threeCols = bundle.packs.length >= 3;

  return (
    <article
      className={`relative flex flex-col overflow-hidden rounded-[1.6rem] border border-gold/30 bg-[#FDF8EF] p-5 shadow-xl shadow-black/20 ${className}`}
      style={style}
    >
      <span
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-1.5"
        style={{ backgroundColor: bundle.bg }}
      />
      {/* 30% OFF badge */}
      <span className="absolute right-4 top-4 z-10 inline-flex flex-col items-center rounded-full bg-[#B3121B] px-2.5 py-1.5 text-center leading-none text-white shadow-md shadow-black/20">
        <span className="text-[13px] font-extrabold tracking-tight">30%</span>
        <span className="text-[9px] font-bold uppercase tracking-[0.12em] text-[#FFD54A]">Off</span>
      </span>

      <h3 className="pr-16 font-heading text-[15px] font-extrabold uppercase leading-tight tracking-tight text-[#0B2E1F]">
        {bundle.name}
      </h3>
      <p className="mt-1.5 text-[12px] leading-relaxed text-neutral-charcoal/60">{bundle.contents}</p>

      <div
        className={`mt-4 grid grid-cols-2 gap-2 ${threeCols ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}
        role="group"
        aria-label={`${bundle.name} pack prices`}
      >
        {bundle.packs.map((option) => (
          <PriceCell
            key={`${option.size}-${option.count}`}
            bundle={bundle}
            option={option}
            preordering={preordering}
          />
        ))}
      </div>

      {bundle.note ? (
        <p className="mt-3 text-[11px] leading-snug text-neutral-charcoal/50">{bundle.note}</p>
      ) : null}
    </article>
  );
}

export default function ChristmasBundles({ phase, daysLeft }: Props = {}) {
  const activePhase = phase ?? getPromoPhase();
  if (activePhase === "hidden" || activePhase === "ended") return null;

  const preordering = activePhase === "preorder";
  const days = daysLeft ?? daysLeftToPreorder();
  const span = (i: number) =>
    i < 3 ? "lg:col-span-2" : i === 4 ? "sm:col-span-2 lg:col-span-3" : "lg:col-span-3";

  return (
    <section
      id="christmas"
      aria-labelledby="christmas-heading"
      className="relative scroll-mt-20 bg-[#0B2E1F] py-20 text-white md:py-28"
      style={{
        backgroundImage:
          "radial-gradient(55% 45% at 50% 0%, rgba(214,164,58,0.20) 0%, rgba(11,46,31,0) 70%)",
      }}
    >
      {/* festive accents */}
      <Snowflake aria-hidden="true" className="pointer-events-none absolute right-6 top-10 h-9 w-9 text-white/10" strokeWidth={1.2} />
      <Snowflake aria-hidden="true" className="pointer-events-none absolute left-8 top-28 h-5 w-5 text-white/10" strokeWidth={1.2} />
      <Gift aria-hidden="true" className="pointer-events-none absolute bottom-16 left-10 h-8 w-8 text-white/10" strokeWidth={1.2} />
      <Star aria-hidden="true" className="pointer-events-none absolute right-16 bottom-24 h-4 w-4 text-gold/30" />

      <div className="container relative mx-auto px-4 sm:px-6">
        {/* Header */}
        <div className="mx-auto mb-10 max-w-3xl text-center md:mb-14">
          <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#E0B75A]/40 bg-[#E0B75A]/10 px-4 py-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#F0D18A] sm:text-[11px]">
            <Star className="h-3 w-3 text-[#E0B75A]" strokeWidth={2.2} />
            {CHRISTMAS_PROMO.eyebrow}
            <Star className="h-3 w-3 text-[#E0B75A]" strokeWidth={2.2} />
          </p>
          <h2
            id="christmas-heading"
            className="font-heading text-4xl font-extrabold tracking-tight sm:text-5xl md:text-6xl"
          >
            {CHRISTMAS_PROMO.headline}
          </h2>
          <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#123A8A] px-4 py-1.5 text-[10px] font-semibold uppercase tracking-[0.16em] text-white sm:text-[11px]">
            Healthy Christmas loading…
          </div>
          <p className="mx-auto mt-4 max-w-lg text-sm leading-relaxed text-white/70 md:text-base">
            {CHRISTMAS_PROMO.subhead}
          </p>
          <div className="mt-5 inline-flex items-center gap-2 whitespace-nowrap rounded-full border border-[#E0B75A]/40 bg-[#E0B75A]/10 px-4 py-1.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-[#F0D18A] sm:text-[11px]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#E0B75A]" />
            {preordering ? (
              <>
                Preorder closes 20 Dec{days > 0 ? <span className="text-white/60">· {days} days left</span> : null}
              </>
            ) : (
              <>Deliveries until 31 Dec</>
            )}
          </div>
        </div>

        {/* Bundle grid — mobile: sticky stacked deck; sm+: 3 + 2 grid */}
        <div className="flex flex-col gap-4 sm:grid sm:grid-cols-2 sm:gap-5 lg:grid-cols-6">
          {CHRISTMAS_PROMO.bundles.map((bundle, i) => (
            <BundleCard
              key={bundle.id}
              bundle={bundle}
              preordering={preordering}
              // mobile-only sticky stack; from sm up it's a normal grid item that stretches to its row
              className={`sticky sm:relative min-h-[15rem] sm:min-h-0 top-[var(--stack-top)] sm:top-auto ${span(i)}`}
              style={{ "--stack-top": `calc(4.5rem + ${i * 0.5}rem)`, zIndex: i + 1 } as CSSProperties}
            />
          ))}
        </div>

        {/* CTA band */}
        <div className="mt-12">
          <div className="mx-auto max-w-3xl overflow-hidden rounded-[1.6rem] border border-[#E0B75A]/30 bg-gradient-to-r from-[#E0B75A] to-[#D6A43A] px-6 py-8 text-center text-[#3A2A00] shadow-xl shadow-black/25 sm:px-10">
            <h3 className="font-heading text-3xl font-extrabold tracking-tight sm:text-4xl">
              {preordering ? "Preorder now!" : "Christmas deliveries in progress"}
            </h3>
            <p className="mt-2 text-sm font-bold uppercase tracking-[0.1em] text-[#5A4300]">
              {preordering ? "Preorder: 1st–20th December" : "Deliveries throughout December"}
            </p>
            <p className="mt-2 inline-flex items-center gap-2 text-[13px] font-semibold text-[#5A4300]">
              <Truck className="h-4 w-4" /> Deliveries throughout December
            </p>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[13px] font-bold">
              <a
                href={`tel:${CHRISTMAS_PROMO.whatsapp}`}
                className="inline-flex items-center gap-1.5 hover:underline"
              >
                <Phone className="h-3.5 w-3.5" />
                {CHRISTMAS_PROMO.whatsappDisplay} | {CHRISTMAS_PROMO.phoneAlt}
              </a>
              <a href="https://www.duksjuice.com" className="inline-flex items-center gap-1.5 hover:underline">
                <Globe className="h-3.5 w-3.5" /> www.duksjuice.com
              </a>
            </div>

            <a
              href={`https://wa.me/${CHRISTMAS_PROMO.whatsapp}`}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-[#0B2E1F] px-6 py-2.5 text-[13px] font-bold text-white transition-colors hover:bg-[#145232]"
            >
              <MessageCircle className="h-4 w-4" />
              Order on WhatsApp
            </a>

            <p className="mt-4 text-[11px] font-medium text-[#5A4300]/80">
              Promo ends 20th December 2026. • Terms and conditions apply.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
