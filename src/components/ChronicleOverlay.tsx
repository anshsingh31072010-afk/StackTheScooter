import { computeSovereignChronicle } from '../game/story';
import { ChapterDefinition, DecisionRecord, PlayerStats, QuestStep, RankId } from '../game/types';
import { Crown, Compass, ScrollText, X } from 'lucide-react';

export function ChapterCardOverlay({
  chapter,
  onContinue,
}: {
  chapter: ChapterDefinition;
  onContinue: () => void;
}) {
  return (
    <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-[#0c0e12]/78 px-6">
      <div className="animate-fade-in-up w-full max-w-xl border border-[#c9a24b]/35 bg-[#101318]/96 px-8 py-10 text-center shadow-[0_32px_90px_rgba(0,0,0,0.75)]">
        <p className="text-xs tracking-widest text-[#c9a24b]">Chapter {chapter.roman}</p>
        <h2 className="font-display mt-3 text-3xl font-semibold tracking-wide text-[#f2ece1] text-balance sm:text-4xl">
          {chapter.title}
        </h2>
        <p className="mt-2 text-xs text-[#9d988d]">
          {chapter.yearText} <span aria-hidden="true">·</span> {chapter.rankLabel}
        </p>
        <div className="mx-auto my-6 h-px w-20 bg-[#c9a24b]/45" />
        <p className="mx-auto max-w-[52ch] text-[15.5px] leading-relaxed text-[#d9d2c5]">
          {chapter.summary}
        </p>
        <button
          type="button"
          onClick={onContinue}
          className="mt-8 inline-flex items-center justify-center rounded border border-[#c9a24b] bg-[#c9a24b] px-7 py-2.5 text-sm font-semibold text-[#111317] transition-colors hover:bg-[#dcb968] whitespace-nowrap shrink-0"
        >
          Begin Chapter {chapter.roman}
        </button>
      </div>
    </div>
  );
}

export function RankUpOverlay({
  info,
  onContinue,
}: {
  info: { rank: RankId; title: string; subtitle: string; perks: string };
  onContinue: () => void;
}) {
  return (
    <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-[#0c0e12]/74 px-6">
      <div className="animate-fade-in-up w-full max-w-lg border border-[#c9a24b]/45 bg-[#11141a]/96 px-8 py-9 text-center shadow-[0_28px_80px_rgba(0,0,0,0.75)]">
        <Crown className="mx-auto h-8 w-8 text-[#c9a24b]" />
        <p className="mt-3 text-xs tracking-widest text-[#c9a24b]">Title Bestowed</p>
        <h2 className="font-display mt-2 text-3xl font-semibold text-[#f2ece1]">{info.title}</h2>
        <p className="mt-1 text-sm italic text-[#b5aea2]">{info.subtitle}</p>
        <div className="mx-auto my-5 h-px w-16 bg-[#c9a24b]/40" />
        <p className="text-sm leading-relaxed text-[#d9d2c5]">{info.perks}</p>
        <button
          type="button"
          onClick={onContinue}
          className="mt-7 rounded border border-[#c9a24b] bg-[#c9a24b] px-7 py-2.5 text-sm font-semibold text-[#111317] transition-colors hover:bg-[#dcb968] whitespace-nowrap shrink-0"
        >
          Continue Journey
        </button>
      </div>
    </div>
  );
}

export function CoronationOverlay({
  stats,
  decisions,
  onExplore,
  onRestart,
}: {
  stats: PlayerStats;
  decisions: DecisionRecord[];
  onExplore: () => void;
  onRestart: () => void;
}) {
  const chronicle = computeSovereignChronicle(stats, decisions);
  return (
    <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center overflow-y-auto bg-[#0c0e12]/80 px-4 py-8">
      <div className="animate-fade-in-up w-full max-w-2xl border border-[#c9a24b]/45 bg-[#101318]/96 px-7 py-8 shadow-[0_32px_96px_rgba(0,0,0,0.8)] sm:px-10">
        <div className="text-center">
          <Crown className="mx-auto h-9 w-9 text-[#c9a24b]" />
          <p className="mt-3 text-xs tracking-widest text-[#c9a24b]">King of Aldenmere</p>
          <h2 className="font-display mt-2 text-3xl font-semibold text-[#f2ece1] text-balance sm:text-4xl">
            {chronicle.epithet}
          </h2>
          <p className="mt-1 text-sm italic text-[#b5aea2]">{chronicle.subtitle}</p>
        </div>

        <div className="mx-auto my-6 h-px w-24 bg-[#c9a24b]/40" />

        <div className="space-y-3 text-[15px] leading-relaxed text-[#e5ded2]">
          <p>{chronicle.opening}</p>
          <p>{chronicle.legacy}</p>
        </div>

        {/* Final Realm Ledger */}
        <div className="mt-6 grid grid-cols-2 gap-4 border-y border-white/10 py-4 sm:grid-cols-4">
          <div>
            <div className="text-xs text-[#9d988d]">Treasury</div>
            <div className="font-tabular mt-1 text-lg text-[#e0bd67]">{stats.silver} Silver</div>
          </div>
          <div>
            <div className="text-xs text-[#9d988d]">Honor</div>
            <div className="font-tabular mt-1 text-lg text-[#f2ece1]">{stats.honor}</div>
          </div>
          <div>
            <div className="text-xs text-[#9d988d]">People’s Trust</div>
            <div className="font-tabular mt-1 text-lg text-[#f2ece1]">{stats.trust}</div>
          </div>
          <div>
            <div className="text-xs text-[#9d988d]">Influence</div>
            <div className="font-tabular mt-1 text-lg text-[#f2ece1]">{stats.influence}</div>
          </div>
        </div>

        {/* Decisions Chronicle */}
        {decisions.length > 0 && (
          <div className="mt-6">
            <h3 className="font-display text-sm tracking-wide text-[#c9a24b]">Chronicle of Your Reign</h3>
            <ul className="mt-3 max-h-44 space-y-2.5 overflow-y-auto pr-2">
              {decisions.map((d, i) => (
                <li key={i} className="border-b border-white/8 pb-2 text-sm last:border-b-0">
                  <div className="flex items-center gap-2 text-xs text-[#9d988d]">
                    <span>Chapter {d.chapter}</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#d9d2c5]">{d.title}</span>
                  </div>
                  <p className="mt-0.5 text-[#f2ece1]/90">{d.choice}</p>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
          <button
            type="button"
            onClick={onExplore}
            className="rounded border border-[#c9a24b] bg-[#c9a24b] px-6 py-2.5 text-sm font-semibold text-[#111317] transition-colors hover:bg-[#dcb968] whitespace-nowrap shrink-0"
          >
            Walk Your Kingdom
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="rounded border border-white/20 bg-transparent px-6 py-2.5 text-sm font-medium text-[#f2ece1] transition-colors hover:border-[#c9a24b]/60 hover:bg-white/6 whitespace-nowrap shrink-0"
          >
            Begin New Reign
          </button>
        </div>
      </div>
    </div>
  );
}

export function JournalDrawer({
  chapter,
  quest,
  distance,
  decisions,
  freeRoam,
  onTravel,
  onClose,
}: {
  chapter: ChapterDefinition;
  quest: QuestStep;
  distance: number;
  decisions: DecisionRecord[];
  freeRoam: boolean;
  onTravel: () => void;
  onClose: () => void;
}) {
  return (
    <div className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-[#0c0e12]/65 px-4">
      <div className="animate-fade-in-up w-full max-w-xl rounded-md border border-[#c9a24b]/35 bg-[#101318]/96 shadow-[0_24px_70px_rgba(0,0,0,0.72)]">
        <div className="flex items-center justify-between border-b border-white/10 px-6 py-4">
          <div className="flex items-center gap-2.5">
            <ScrollText className="h-4 w-4 text-[#c9a24b]" />
            <h3 className="font-display text-base font-semibold tracking-wide text-[#f2ece1]">
              Chronicle & Objectives
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close journal"
            className="rounded p-1.5 text-[#9d988d] transition-colors hover:bg-white/8 hover:text-[#f2ece1]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-6 px-6 py-5">
          <div>
            <p className="text-xs text-[#9d988d]">
              Chapter {chapter.roman} <span aria-hidden="true">·</span> {chapter.title}
            </p>
            <h4 className="font-display mt-1 text-xl text-[#f2ece1]">
              {freeRoam ? 'King of Aldenmere — Free Exploration' : quest.title}
            </h4>
            <p className="mt-2 text-sm leading-relaxed text-[#cfc8ba]">
              {freeRoam
                ? 'Your valley stands at peace. Walk from Redbrook Village to the High Citadel terrace whenever you wish.'
                : quest.objective}
            </p>
            {!freeRoam && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/8 pt-3">
                <span className="font-tabular text-xs text-[#9d988d]">
                  Target: {quest.targetLabel} · {distance}m away
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onTravel();
                    onClose();
                  }}
                  className="inline-flex items-center gap-1.5 rounded border border-[#c9a24b]/50 bg-[#c9a24b]/12 px-3.5 py-1.5 text-xs font-medium text-[#e6c873] transition-colors hover:bg-[#c9a24b]/22 whitespace-nowrap shrink-0"
                >
                  <Compass className="h-3.5 w-3.5" />
                  Ride to Objective
                </button>
              </div>
            )}
          </div>

          <div className="border-t border-white/10 pt-4">
            <h5 className="font-display text-sm tracking-wide text-[#c9a24b]">Recorded Choices</h5>
            {decisions.length === 0 ? (
              <p className="mt-2 text-sm italic text-[#8b867d]">
                No major judgments recorded yet. Your story begins in Redbrook.
              </p>
            ) : (
              <ul className="mt-3 max-h-48 space-y-2.5 overflow-y-auto pr-2">
                {decisions.map((d, i) => (
                  <li key={i} className="border-b border-white/8 pb-2 text-sm last:border-b-0">
                    <div className="text-xs text-[#9d988d]">
                      Chapter {d.chapter} <span aria-hidden="true">·</span> {d.title}
                    </div>
                    <div className="mt-0.5 text-[#f2ece1]/90">{d.choice}</div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
