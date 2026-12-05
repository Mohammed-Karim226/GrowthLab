"use client";

import SectionReveal from "@/components/home/SectionReveal";
import PlatformAudienceResults from "@/components/home/PlatformAudienceResults";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import type { Testimonial } from "@/lib/landing";
import type { TestimonialFollowers } from "@/lib/testimonials/followers";
import { cn } from "@/lib/utils";
import {
  faFacebook,
  faInstagram,
  faTiktok,
  faYoutube,
} from "@fortawesome/free-brands-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { motion, useReducedMotion } from "framer-motion";
import {
  ChevronLeft,
  ChevronRight,
  Expand,
  Eye,
  Medal,
  Quote,
  Radar,
  Sparkles,
  TrendingUp,
  Users,
} from "lucide-react";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import Image from "next/image";
import type { KeyboardEvent as ReactKeyboardEvent, ReactNode } from "react";
import { useEffect, useMemo, useState } from "react";

type TestimonialsSectionProps = {
  testimonials: Testimonial[];
  followers: TestimonialFollowers;
};

const orbitSlots = [
  "left-[4%] top-[18%]",
  "left-[17%] bottom-[10%]",
  "left-1/2 top-[4%] -translate-x-1/2",
  "right-[17%] bottom-[10%]",
  "right-[4%] top-[18%]",
  "left-1/2 bottom-[2%] -translate-x-1/2",
];

const platformItems = [
  {
    name: "TikTok",
    key: "tiktok",
    icon: faTiktok,
    color: "#69C9D0",
    glow: "shadow-[0_0_34px_rgba(105,201,208,0.16)]",
  },
  {
    name: "Instagram",
    key: "instagram",
    icon: faInstagram,
    color: "#E1306C",
    glow: "shadow-[0_0_34px_rgba(225,48,108,0.18)]",
  },
  {
    name: "YouTube",
    key: "youtube",
    icon: faYoutube,
    color: "#FF3B30",
    glow: "shadow-[0_0_34px_rgba(255,59,48,0.18)]",
  },
  {
    name: "Facebook",
    key: "facebook",
    icon: faFacebook,
    color: "#1877F2",
    glow: "shadow-[0_0_34px_rgba(24,119,242,0.18)]",
  },
] as const;

const audienceExponents: Record<string, number> = { k: 3, m: 6, b: 9 };
// Keep every digit of whole counts, including counts displayed in trillions.
const compactCountOptions = { notation: "compact", maximumFractionDigits: 12 } as const;

function formatAudienceCount(value: string, format: ReturnType<typeof useFormatter>) {
  const [, digits, suffix = ""] = /^(\d+(?:\.\d+)?)([kmb])?$/i.exec(value.trim()) ?? [];
  const count = Number(`${digits}e${audienceExponents[suffix.toLowerCase()] ?? 0}`);

  if (!Number.isFinite(count)) return { count: null, compact: value, exact: value };
  return {
    count,
    compact: format.number(count, compactCountOptions),
    exact: format.number(count),
  };
}

const AUTOPLAY_MS = 5200;

export default function TestimonialsSection({
  testimonials,
  followers,
}: TestimonialsSectionProps) {
  const locale = useLocale();
  const isRTL = locale === "ar";
  const t = useTranslations("testimonials");
  const format = useFormatter();
  const prefersReducedMotion = useReducedMotion();
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [achievementOpen, setAchievementOpen] = useState(false);

  const stories = useMemo(() => testimonials.slice(0, 6).map((item) => {
    const before = formatAudienceCount(item.before, format);
    const after = formatAudienceCount(item.after, format);
    const audience = isRTL
      ? `${after.compact} ← ${before.compact}`
      : `${before.compact} → ${after.compact}`;
    return {
      ...item,
      audienceBefore: before,
      audienceAfter: after,
      audience,
      audienceTitle: t("followerRange", { before: before.exact, after: after.exact }),
    };
  }), [format, isRTL, t, testimonials]);
  const active = stories[activeIndex] ?? stories[0];

  useEffect(() => {
    if (
      stories.length <= 1 ||
      prefersReducedMotion ||
      isPaused ||
      achievementOpen
    )
      return;
    const interval = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % stories.length);
    }, AUTOPLAY_MS);
    return () => window.clearInterval(interval);
  }, [achievementOpen, prefersReducedMotion, stories.length, isPaused]);

  const goTo = (index: number) => {
    setAchievementOpen(false);
    setActiveIndex((index + stories.length) % stories.length);
  };

  const goLeft = () => goTo(activeIndex + (isRTL ? 1 : -1));
  const goRight = () => goTo(activeIndex + (isRTL ? -1 : 1));

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      goTo(activeIndex + (isRTL ? -1 : 1));
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      goTo(activeIndex + (isRTL ? 1 : -1));
    }
  };

  if (!active) return null;

  const before = active.audienceBefore.count;
  const after = active.audienceAfter.count;
  const views = active.monthlyViews;
  const activeFollowers = followers[active.analyticsKey];
  const quoteAttributionKey = `items.${activeIndex}.quoteAttribution`;
  const viewsLabelKey = `items.${activeIndex}.viewsLabel`;
  const growthRatio =
    before !== null && after !== null && before > 0
      ? (after - before) / before
      : null;
  const growthValue = growthRatio === null
    ? active.audienceAfter.compact
    : new Intl.NumberFormat(locale, {
        style: "percent",
        signDisplay: "exceptZero",
        ...(Math.abs(growthRatio) < 0.01
          ? { maximumSignificantDigits: 1 }
          : { maximumFractionDigits: 0 }),
      }).format(growthRatio);

  return (
    <section
      id="testimonials"
      className="relative overflow-hidden py-24 sm:py-28 lg:py-36"
    >
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,rgba(8,145,178,0.2),transparent_36%),radial-gradient(circle_at_18%_72%,rgba(245,158,11,0.15),transparent_28%),linear-gradient(180deg,rgba(5,7,15,0.15),rgba(3,6,20,0.78))]" />
        <div className="absolute left-1/2 top-20 h-[48rem] w-[48rem] -translate-x-1/2 rounded-full border border-cyan-300/10" />
        <div className="absolute left-1/2 top-28 h-[38rem] w-[38rem] -translate-x-1/2 rounded-full border border-white/5" />
        <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.025)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.018)_1px,transparent_1px)] bg-[size:72px_72px] opacity-30" />
      </div>

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionReveal>
          <div className="mx-auto mb-16 max-w-3xl text-center">
            <div className="liquid-glass mx-auto mb-6 inline-flex items-center gap-3 rounded-full px-5 py-2">
              <Radar className="h-4 w-4 text-cyan-300" />
              <span className="text-xs font-semibold uppercase tracking-[0.28em] text-cyan-200">
                {t("badge")}
              </span>
            </div>

            <h2 className="font-satoshi text-4xl font-bold leading-tight text-white sm:text-6xl lg:text-7xl">
              {t("titleLine1")}{" "}
              <span className="bg-linear-to-r from-[#F59E0B] via-[#22D3EE] to-[#A855F7] bg-clip-text text-transparent">
                {t("titleLine2Prefix")}
                {t("titleLine2Highlight")}
                {t("titleLine2Suffix")}
              </span>
            </h2>

            <p className="mx-auto mt-6 max-w-xl text-base leading-8 text-slate-400 sm:text-lg">
              {t("description")}
            </p>
          </div>
        </SectionReveal>

        <div
          className="relative min-h-[720px] lg:min-h-[780px]"
          role="group"
          aria-roledescription="carousel"
          aria-label={t("badge")}
          tabIndex={0}
          onKeyDown={handleKeyDown}
          onMouseEnter={() => setIsPaused(true)}
          onMouseLeave={() => setIsPaused(false)}
          onFocusCapture={() => setIsPaused(true)}
          onBlurCapture={() => setIsPaused(false)}
        >
          <motion.div
            aria-hidden
            className="absolute left-1/2 top-1/2 hidden h-[620px] w-[620px] -translate-x-1/2 -translate-y-1/2 rounded-full lg:block"
            animate={prefersReducedMotion ? undefined : { rotate: 360 }}
            transition={{ duration: 54, repeat: Infinity, ease: "linear" }}
          >
            <div className="absolute inset-0 rounded-full border border-dashed border-cyan-300/18" />
            <div className="absolute inset-16 rounded-full border border-white/10" />
            <div className="absolute inset-32 rounded-full border border-amber-300/10" />
          </motion.div>

          <div className="absolute inset-0 hidden lg:block">
            {stories.map((item, index) => {
              const isActive = index === activeIndex;
              return (
                <motion.button
                  type="button"
                  key={item.name}
                  onClick={() => goTo(index)}
                  aria-label={t(`items.${index}.name`)}
                  aria-current={isActive}
                  className={cn(
                    "liquid-glass group absolute w-[214px] rounded-[28px] p-3 text-left outline-none transition-all focus-visible:ring-4 focus-visible:ring-cyan-400/30",
                    orbitSlots[index % orbitSlots.length],
                    isActive
                      ? "border-cyan-300/60 shadow-[0_24px_80px_rgba(34,211,238,0.2)]"
                      : "opacity-70 hover:opacity-100 hover:-translate-y-1",
                    isRTL && "text-right",
                  )}
                  animate={
                    prefersReducedMotion
                      ? undefined
                      : { y: isActive ? [-3, -12, -3] : [0, -7, 0] }
                  }
                  transition={{
                    duration: 4 + index * 0.35,
                    repeat: Infinity,
                    ease: "easeInOut",
                  }}
                >
                  <div className="flex items-center gap-3">
                    <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-2xl ring-1 ring-white/20">
                      <Image
                        src={item.avatar}
                        alt={t(`items.${index}.name`)}
                        fill
                        className="object-cover"
                        sizes="48px"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-white">
                        {t(`items.${index}.name`)}
                      </p>
                      <p className="truncate text-xs text-cyan-200/70">
                        {t(`items.${index}.category`)}
                      </p>
                    </div>
                  </div>
                  <div className="mt-3 flex items-center justify-between rounded-2xl bg-white/[0.055] px-3 py-2">
                    <span className="text-[10px] uppercase tracking-[0.22em] text-slate-500">
                      {t("now")}
                    </span>
                    <bdi
                      className="text-sm font-bold text-emerald-300"
                      title={item.audienceAfter.exact}
                    >
                      {item.audienceAfter.compact}
                    </bdi>
                  </div>
                </motion.button>
              );
            })}
          </div>

          <SectionReveal delay={0.12}>
            <motion.article
              id="active-testimonial"
              key={activeIndex}
              initial={{ opacity: 0, scale: 0.96, y: 28 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
              className="liquid-card relative z-10 mx-auto grid max-w-5xl overflow-hidden rounded-[40px] lg:grid-cols-[0.9fr_1.1fr]"
            >
              <div className="relative min-h-[420px] overflow-hidden p-6 sm:p-8">
                <div className="absolute inset-0 bg-[radial-gradient(circle_at_30%_16%,rgba(245,158,11,0.22),transparent_30%),radial-gradient(circle_at_78%_80%,rgba(34,211,238,0.24),transparent_36%)]" />
                <motion.div
                  aria-hidden
                  className="absolute -left-24 top-12 h-72 w-72 rounded-full border border-cyan-300/20"
                  animate={prefersReducedMotion ? undefined : { rotate: -360 }}
                  transition={{
                    duration: 38,
                    repeat: Infinity,
                    ease: "linear",
                  }}
                />

                <div className="relative flex h-full flex-col justify-between">
                  <div className="flex items-center justify-between gap-3">
                    <div className="liquid-glass inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold uppercase tracking-[0.22em] text-emerald-300">
                      <span className="h-2 w-2 rounded-full bg-emerald-300 shadow-[0_0_18px_rgba(110,231,183,0.9)]" />
                      {t("verified")}
                    </div>
                    <Sparkles className="h-5 w-5 text-amber-300" />
                  </div>

                  {active.achievementImage ? (
                    <AchievementProof
                      image={active.achievementImage}
                      avatar={active.avatar}
                      name={t(`items.${activeIndex}.name`)}
                      alt={t(`items.${activeIndex}.achievementAlt`)}
                      badge={t("achievementBadge")}
                      summary={t(`items.${activeIndex}.achievementSummary`)}
                      viewLabel={t("viewAchievement")}
                      onOpen={() => setAchievementOpen(true)}
                    />
                  ) : (
                    <div className="mx-auto my-10 grid place-items-center">
                      <div className="relative h-52 w-52 sm:h-64 sm:w-64">
                        <div className="absolute inset-0 rounded-[42px] bg-linear-to-br from-cyan-300/30 via-white/10 to-amber-300/30 blur-2xl" />
                        <div className="absolute inset-4 rotate-6 rounded-[38px] border border-white/15 bg-white/5" />
                        <div className="relative h-full w-full overflow-hidden rounded-[42px] border border-white/20 shadow-[0_30px_90px_rgba(0,0,0,0.45)]">
                          <Image
                            src={active.avatar}
                            alt={t(`items.${activeIndex}.name`)}
                            fill
                            className="object-cover"
                            sizes="(min-width: 640px) 256px, 208px"
                            priority={activeIndex === 0}
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-3">
                    <MetricPill
                      label={t("before")}
                      value={active.audienceBefore.compact}
                      valueTitle={active.audienceBefore.exact}
                    />
                    <MetricPill
                      label={t("now")}
                      value={active.audienceAfter.compact}
                      valueTitle={active.audienceAfter.exact}
                      active
                    />
                  </div>
                </div>
              </div>

              <div className="relative flex min-h-[420px] flex-col justify-between p-6 sm:p-8 lg:p-10">
                <Quote className="h-10 w-10 text-cyan-300/70" />

                <div>
                  <p className="mb-4 text-sm font-semibold uppercase tracking-[0.28em] text-cyan-200/80">
                    {t(`items.${activeIndex}.category`)}
                  </p>
                  <h3 className="text-3xl font-semibold text-white sm:text-5xl">
                    {t(`items.${activeIndex}.name`)}
                  </h3>
                  <blockquote className="mt-8 text-xl leading-9 text-slate-100 sm:text-2xl sm:leading-10">
                    &ldquo;{t(`items.${activeIndex}.quote`)}&rdquo;
                  </blockquote>
                  {t.has(quoteAttributionKey) && (
                    <p className="mt-2 text-sm font-semibold text-slate-300">
                      {t(quoteAttributionKey)}
                    </p>
                  )}
                </div>

                <PlatformAudienceResults
                  platforms={platformItems}
                  growth={active.platformGrowth}
                  totals={activeFollowers}
                />

                <div className="mt-8 grid gap-2 sm:grid-cols-4">
                  <SignalCard
                    icon={<TrendingUp className="h-5 w-5" />}
                    label={t("growth")}
                    value={growthValue}
                    valueTitle={growthRatio === null ? active.audienceAfter.exact : undefined}
                    tone="cyan"
                  />
                  <SignalCard
                    icon={<Eye className="h-5 w-5" />}
                    label={t(t.has(viewsLabelKey) ? viewsLabelKey : "monthlyViews")}
                    value={views === undefined ? "-" : format.number(views, compactCountOptions)}
                    valueTitle={views === undefined ? undefined : format.number(views)}
                    tone="emerald"
                  />
                  <SignalCard
                    icon={<Users className="h-5 w-5" />}
                    label={t("audience")}
                    value={active.audience}
                    valueTitle={active.audienceTitle}
                    tone="gold"
                  />
                  <SignalCard
                    icon={<Radar className="h-5 w-5" />}
                    label={t("afterLabel", { days: active.afterDays })}
                    value={active.audienceAfter.compact}
                    valueTitle={active.audienceAfter.exact}
                    tone="violet"
                  />
                  <motion.div
                    whileHover={{ scale: 1.05 }}
                    className="col-span-full mt-2 rounded-2xl bg-white/5 p-4 text-center border border-white/10"
                  >
                    <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-slate-400">
                      {t("Performance Summary")}
                    </p>
                    <p className="text-xs text-white uppercase">
                      {t("consistent month-over-month growth")}
                    </p>
                  </motion.div>
                </div>
              </div>
            </motion.article>
          </SectionReveal>

          {stories.length > 1 && (
            <>
              <CarouselArrow
                side="left"
                label={
                  isRTL ? t("nextTestimonial") : t("previousTestimonial")
                }
                onClick={goLeft}
              />
              <CarouselArrow
                side="right"
                label={
                  isRTL ? t("previousTestimonial") : t("nextTestimonial")
                }
                onClick={goRight}
              />
            </>
          )}
        </div>

        <div
          className="mt-10 flex items-center justify-center gap-2.5"
          role="tablist"
          aria-label={t("badge")}
        >
          {stories.map((item, index) => {
            const isActive = index === activeIndex;
            return (
              <button
                key={`dot-${item.name}`}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-label={t(`items.${index}.name`)}
                onClick={() => goTo(index)}
                className={cn(
                  "h-2.5 rounded-full transition-all duration-500 focus-visible:ring-2 focus-visible:ring-cyan-400/60",
                  isActive
                    ? "w-10 bg-linear-to-r from-cyan-300 to-blue-500 shadow-[0_0_16px_rgba(34,211,238,0.55)]"
                    : "w-2.5 bg-white/20 hover:bg-white/40",
                )}
              />
            );
          })}
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:hidden">
          {stories.map((item, index) => (
            <button
              type="button"
              key={`mobile-${item.name}`}
              onClick={() => goTo(index)}
              aria-current={index === activeIndex}
              className={cn(
                "app-button-motion liquid-glass hover-lift flex min-h-20 items-center gap-3 rounded-[24px] p-3 text-left",
                index === activeIndex &&
                  "border-cyan-300/60 shadow-[0_18px_50px_rgba(34,211,238,0.18)]",
                isRTL && "text-right",
              )}
            >
              <Image
                src={item.avatar}
                alt={t(`items.${index}.name`)}
                width={48}
                height={48}
                className="h-12 w-12 rounded-2xl object-cover"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-white">
                  {t(`items.${index}.name`)}
                </p>
                <p className="truncate text-xs text-slate-400" title={item.audienceTitle}>
                  {item.audience}
                </p>
              </div>
            </button>
          ))}
        </div>

        <SectionReveal delay={0.24}>
          <div className="mt-20">
            <p className="mb-8 text-center text-sm font-semibold uppercase tracking-[0.28em] text-slate-500">
              {t("trustedByCreatorsOn")}
            </p>
            <div className="mx-auto flex max-w-3xl flex-wrap justify-center gap-4">
              {platformItems.map((platform) => (
                <motion.div
                  key={platform.name}
                  whileHover={
                    prefersReducedMotion ? undefined : { y: -8, scale: 1.05 }
                  }
                  className={cn(
                    "liquid-glass group flex min-h-16 items-center gap-3 rounded-full px-5",
                    platform.glow,
                  )}
                >
                  <FontAwesomeIcon
                    icon={platform.icon}
                    className="h-6 w-6 transition-transform group-hover:scale-110"
                    style={{ color: platform.color }}
                  />
                  <span className="text-sm font-medium text-slate-300 group-hover:text-white">
                    {platform.name}
                  </span>
                </motion.div>
              ))}
            </div>
            <p className="mt-8 text-center text-sm text-slate-500">
              {t("thousandsMore")}
            </p>
          </div>
        </SectionReveal>
      </div>

      {active.achievementImage && (
        <Dialog open={achievementOpen} onOpenChange={setAchievementOpen}>
          <DialogContent className="max-w-5xl overflow-hidden border-emerald-300/25 bg-[#02070b]/95 p-3 sm:p-5">
            <DialogTitle className="sr-only">
              {t("achievementDialogTitle", {
                name: t(`items.${activeIndex}.name`),
              })}
            </DialogTitle>
            <DialogDescription className="sr-only">
              {t(`items.${activeIndex}.achievementSummary`)}
            </DialogDescription>
            <div className="flex max-h-[86vh] items-center justify-center overflow-hidden rounded-2xl bg-black/40">
              <Image
                src={active.achievementImage}
                alt={t(`items.${activeIndex}.achievementAlt`)}
                width={1024}
                height={1536}
                className="max-h-[86vh] w-auto max-w-full object-contain"
                sizes="(min-width: 1024px) 900px, calc(100vw - 3rem)"
              />
            </div>
          </DialogContent>
        </Dialog>
      )}
    </section>
  );
}

function AchievementProof({
  image,
  avatar,
  name,
  alt,
  badge,
  summary,
  viewLabel,
  onOpen,
}: {
  image: string;
  avatar: string;
  name: string;
  alt: string;
  badge: string;
  summary: string;
  viewLabel: string;
  onOpen: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={viewLabel}
      className="group mx-auto my-8 block w-full max-w-[310px] text-start outline-none sm:max-w-[340px]"
    >
      <span className="mb-4 flex items-center gap-4 px-1">
        <span className="relative size-16 shrink-0 overflow-hidden rounded-[20px] border border-emerald-300/35 bg-[#07110f] shadow-[0_10px_30px_rgba(0,0,0,0.4),0_0_24px_rgba(52,211,153,0.16)] ring-4 ring-emerald-300/[0.06] transition group-hover:border-emerald-300/65 group-hover:ring-emerald-300/[0.12]">
          <Image src={avatar} alt={name} fill className="object-cover" sizes="64px" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-base font-semibold text-white">
            {name}
          </span>
          <span className="mt-1 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-emerald-300">
            <Medal className="size-3.5 shrink-0" aria-hidden />
            {badge}
          </span>
          <span className="mt-1.5 block text-xs leading-5 text-slate-400">
            {summary}
          </span>
        </span>
      </span>

      <div className="relative aspect-[2/3] overflow-hidden rounded-[28px] border border-emerald-300/25 bg-[#050b0d] shadow-[0_28px_80px_rgba(0,0,0,0.5),0_0_40px_rgba(52,211,153,0.1)] transition duration-500 group-hover:-translate-y-1 group-hover:border-emerald-300/55 group-hover:shadow-[0_34px_90px_rgba(0,0,0,0.55),0_0_48px_rgba(52,211,153,0.18)] group-focus-visible:ring-4 group-focus-visible:ring-emerald-300/30">
        <Image
          src={image}
          alt={alt}
          fill
          className="object-cover transition-transform duration-700 group-hover:scale-[1.015]"
          sizes="(min-width: 640px) 340px, 310px"
        />
        <span className="absolute end-3 top-3 grid size-10 place-items-center rounded-full border border-white/20 bg-black/65 text-white shadow-lg backdrop-blur-md transition group-hover:border-emerald-300/50 group-hover:bg-emerald-950/80 group-hover:text-emerald-200">
          <Expand className="size-4" aria-hidden />
        </span>
      </div>
    </button>
  );
}

function CarouselArrow({
  side,
  label,
  onClick,
}: {
  side: "left" | "right";
  label: string;
  onClick: () => void;
}) {
  const Icon = side === "left" ? ChevronLeft : ChevronRight;

  return (
    <motion.button
      type="button"
      aria-label={label}
      aria-controls="active-testimonial"
      title={label}
      onClick={onClick}
      whileTap={{ scale: 0.9 }}
      whileHover={{ scale: 1.08 }}
      className={cn(
        "group absolute top-1/2 z-30 grid size-12 -translate-y-1/2 place-items-center rounded-full border border-white/20 bg-[#06101d]/85 text-white shadow-[0_12px_36px_rgba(0,0,0,0.5),0_0_28px_rgba(34,211,238,0.14)] backdrop-blur-xl transition-colors hover:border-cyan-300/60 hover:text-cyan-100 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-cyan-400/35 sm:size-14 lg:hidden",
        side === "left" ? "-left-1 sm:left-2" : "-right-1 sm:right-2",
      )}
    >
      <span className="absolute inset-1 rounded-full bg-linear-to-br from-white/15 via-cyan-300/5 to-blue-500/15 opacity-80 transition-opacity group-hover:opacity-100" />
      <span
        className={cn(
          "absolute top-1/2 h-px w-3 -translate-y-1/2 bg-linear-to-r from-transparent to-cyan-300/70 opacity-0 transition-all group-hover:w-4 group-hover:opacity-100",
          side === "left" ? "right-1" : "left-1 rotate-180",
        )}
      />
      <Icon
        className="relative z-10 size-6 transition-transform group-hover:scale-110 sm:size-7"
        strokeWidth={2.2}
        aria-hidden
      />
    </motion.button>
  );
}

function MetricPill({
  label,
  value,
  valueTitle,
  active,
}: {
  label: string;
  value: string;
  valueTitle: string;
  active?: boolean;
}) {
  return (
    <div
      className={cn(
        "liquid-glass rounded-[22px] p-4",
        active && "border-emerald-300/35",
      )}
    >
      <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-slate-500">
        {label}
      </p>
      <p
        title={valueTitle}
        className={cn(
          "mt-2 text-2xl font-bold",
          active ? "text-emerald-300" : "text-white",
        )}
      >
        {value}
      </p>
    </div>
  );
}

function SignalCard({
  icon,
  label,
  value,
  valueTitle,
  tone,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  valueTitle?: string;
  tone: "cyan" | "gold" | "violet" | "emerald";
}) {
  const toneClass = {
    cyan: "text-cyan-300 border-cyan-300/20",
    gold: "text-amber-300 border-amber-300/20",
    violet: "text-violet-300 border-violet-300/20",
    emerald: "text-emerald-300 border-emerald-300/20",
  }[tone];

  return (
    <div
      className={cn(
        "liquid-glass hover-lift h-full rounded-[24px] p-4",
        toneClass,
      )}
    >
      <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-2xl bg-white/10">
        {icon}
      </div>
      <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-slate-400">
        {label}
      </p>
      <p className="mt-1.5 text-lg font-semibold text-white" title={valueTitle}>
        {value}
      </p>
    </div>
  );
}
