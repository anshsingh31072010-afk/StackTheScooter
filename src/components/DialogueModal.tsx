import { DialogueChoice, DialogueNode, PlayerStats } from '../game/types';
import { X } from 'lucide-react';

interface DialogueModalProps {
  node: DialogueNode;
  stats: PlayerStats;
  onSelect: (choice: DialogueChoice) => void;
  onClose: () => void;
}

const TONE_ACCENT: Record<DialogueNode['portraitTone'], string> = {
  gold: 'text-[#d9b65f]',
  iron: 'text-[#b7c0cc]',
  sage: 'text-[#89b595]',
  crimson: 'text-[#d67a74]',
  slate: 'text-[#b4bac4]',
};

export function DialogueModal({ node, stats, onSelect, onClose }: DialogueModalProps) {
  return (
    <div className="pointer-events-auto fixed inset-x-0 bottom-6 z-30 flex justify-center px-4">
      <div className="animate-fade-in-up w-full max-w-3xl rounded-md border border-[#c9a24b]/35 bg-[#101318]/94 shadow-[0_24px_64px_rgba(0,0,0,0.68)]">
        {/* Speaker header */}
        <div className="flex items-start justify-between gap-4 border-b border-white/10 px-6 py-4">
          <div>
            <h3 className={`font-display text-lg font-semibold tracking-wide ${TONE_ACCENT[node.portraitTone]}`}>
              {node.speaker}
            </h3>
            <p className="mt-0.5 text-xs tracking-wide text-[#9d988d]">{node.role}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialogue"
            className="rounded p-1.5 text-[#9d988d] transition-colors hover:bg-white/8 hover:text-[#f2ece1]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Spoken prose */}
        <div className="space-y-3 px-6 py-5 text-[15px] leading-relaxed text-[#f2ece1]">
          {node.text.map((paragraph, idx) => (
            <p key={idx} className="max-w-[68ch]">
              {paragraph}
            </p>
          ))}
        </div>

        {/* Choices */}
        <div className="space-y-2 border-t border-white/10 px-6 py-4">
          {node.choices.map((choice, idx) => {
            const locked = Boolean(choice.requires && stats[choice.requires.stat] < choice.requires.min);
            return (
              <button
                key={choice.id}
                type="button"
                disabled={locked}
                onClick={() => onSelect(choice)}
                className={`group flex w-full items-start justify-between gap-4 rounded border px-4 py-3 text-left transition-colors ${
                  locked
                    ? 'cursor-not-allowed border-white/8 bg-white/[0.02] text-[#78746c]'
                    : 'border-white/12 bg-white/[0.03] text-[#f2ece1] hover:border-[#c9a24b]/60 hover:bg-[#c9a24b]/12'
                }`}
              >
                <div className="flex items-start gap-3">
                  <span className="font-tabular mt-0.5 text-xs text-[#c9a24b]">{idx + 1}.</span>
                  <div>
                    <div className="text-[14.5px] font-medium leading-snug">{choice.text}</div>
                    {choice.subtext && (
                      <div className={`mt-1 text-xs ${locked ? 'text-[#78746c]' : 'text-[#a8a296]'}`}>
                        {choice.subtext}
                      </div>
                    )}
                  </div>
                </div>
                {locked && choice.requires && (
                  <span className="font-tabular shrink-0 text-xs text-[#c26e68]">
                    Needs {choice.requires.label}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
