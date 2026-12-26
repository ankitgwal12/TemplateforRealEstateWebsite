import React, { useState } from 'react';
import { ShieldCheck, SunMedium, Waves, Layers } from 'lucide-react';
import { ExpandableCard } from './ExpandableCard';
import { useBlurToFocus, useReveal, useBgTransform } from '../hooks/useAnimations';

const CRAFT_PILLARS = [
  {
    id: 'cantilever',
    index: '01',
    icon: Layers,
    title: 'Post-Tensioned Cantilevers',
    summary: 'Column-free corner living pavilions spanning panoramic sea and lake horizons.',
    detail:
      'Every flagship listing is evaluated for structural efficiency, ceiling clear-height, and unobstructed span geometry—ensuring natural light reaches deep into dining and gallery spaces without intrusive piers.',
    specs: ['3.2m+ Clear Ceiling Focus', 'Wide-Span Glazing Lines', 'Minimal Column Interruptions'],
  },
  {
    id: 'acoustic',
    index: '02',
    icon: Waves,
    title: 'Acoustic & Double-Glazed Envelopes',
    summary: 'Quiet sanctuary interiors buffered from coastal wind and urban corridors.',
    detail:
      'We inspect facade assembly quality, low-E solar glass ratings, and laminated balcony doors during private walkthroughs—critical for high-floor residences along Palm Beach Road and Powai Lake.',
    specs: ['Double-Glazed Facade Review', 'Low-E Solar Heat Control', 'Cross-Ventilation Orientation'],
  },
  {
    id: 'daylight',
    index: '03',
    icon: SunMedium,
    title: 'Passive Light & Thermal Rhythm',
    summary: 'Solar louver screening calibrated for western sunset exposure and glare control.',
    detail:
      'Orientations are audited across morning and late-afternoon light bands so balconies stay usable year-round, reducing active cooling demand while framing warm twilight interiors.',
    specs: ['East & West Exposure Audit', 'Deep Shaded Deck Ratios', 'Natural Breeze Flow Check'],
  },
  {
    id: 'provenance',
    index: '04',
    icon: ShieldCheck,
    title: 'Title & MahaRERA Diligence',
    summary: 'Transparent verification prior to scheduling private buyer walkthroughs.',
    detail:
      'Before recommending any mandate, our desk reconciles carpet area against MahaRERA filings, verifies occupancy certificates, checks parking bay allotments, and reviews society transfer documentation.',
    specs: ['MahaRERA Record Match', 'OC & Clear-Title Review', 'Society NOC Guidance'],
  },
];

export const ExpandableCraftSection: React.FC = () => {
  const [expandedId, setExpandedId] = useState<string>('cantilever');
  const headRef = useBlurToFocus<HTMLDivElement>(0.05);
  const gridRef = useReveal<HTMLDivElement>({
    staggerSelector: '.craft-item',
    y: 24,
    duration: 0.78,
    stagger: 0.085,
  });
  const bgRef = useBgTransform<HTMLElement>('#F7F5F0', '#F1EDE5', {
    start: 'top 90%',
    end: 'top 25%',
  });

  return (
    <section ref={bgRef} className="bg-[#F7F5F0]">
      <div className="max-w-[1380px] mx-auto px-6 lg:px-10 py-24 lg:py-28">
        <div
          ref={headRef}
          className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14"
        >
          <div className="max-w-2xl">
            <p className="text-xs font-medium tracking-[0.2em] text-[#B99A68] mb-3">
              Architectural Craft
            </p>
            <h2 className="font-display text-3xl sm:text-5xl font-medium text-[#171717] tracking-[-0.025em] leading-[1.08] text-balance">
              Details You Feel Before You Notice Them.
            </h2>
          </div>
          <p className="text-sm text-[#77736D] max-w-sm leading-relaxed">
            Select any discipline below to expand how we evaluate engineering quality, comfort, and
            legal provenance across every home.
          </p>
        </div>

        <div ref={gridRef} className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-7">
          {CRAFT_PILLARS.map((item) => {
            const Icon = item.icon;
            const isOpen = expandedId === item.id;
            return (
              <div key={item.id} className="craft-item">
                <ExpandableCard
                  index={item.index}
                  icon={<Icon className="w-5 h-5 text-[#B99A68] shrink-0" aria-hidden="true" />}
                  title={item.title}
                  summary={item.summary}
                  expanded={isOpen}
                  onToggle={(next) => setExpandedId(next ? item.id : '')}
                >
                  <div className="flex flex-col gap-4">
                    <p className="text-sm text-[#222222] leading-[1.7]">{item.detail}</p>
                    <p className="text-xs text-[#77736D] flex flex-wrap items-center gap-x-2.5 gap-y-1">
                      {item.specs.map((spec, sIdx) => (
                        <React.Fragment key={spec}>
                          {sIdx > 0 && <span aria-hidden="true">·</span>}
                          <span>{spec}</span>
                        </React.Fragment>
                      ))}
                    </p>
                  </div>
                </ExpandableCard>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
