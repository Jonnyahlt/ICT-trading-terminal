import React from 'react';
import { MENTOR_ROLES, MENTOR_TONES, MentorRoleChoice, MentorToneId } from '../data/mentorTeam';

interface MentorTeamPickerProps {
  roleLock: MentorRoleChoice;
  tone: MentorToneId;
  onChange: (next: { roleLock: MentorRoleChoice; tone: MentorToneId }) => void;
}

/** Choose who leads (Auto or a locked role) and the tone. Used in chat and in Settings. */
export const MentorTeamPicker: React.FC<MentorTeamPickerProps> = ({ roleLock, tone, onChange }) => {
  const roleCard = (id: MentorRoleChoice, icon: string, name: string, text: string, sub?: string) => {
    const active = roleLock === id;
    return (
      <button
        key={id}
        type="button"
        onClick={() => onChange({ roleLock: id, tone })}
        aria-pressed={active}
        className={`p-3 rounded-xl border text-left transition ${
          active ? 'bg-cyan-950/60 border-cyan-500/70 ring-1 ring-cyan-400/40' : 'bg-slate-950 border-slate-800 hover:border-slate-600'
        }`}
      >
        <div className="flex items-center gap-2 mb-1">
          <span className="text-base">{icon}</span>
          <span className="font-bold text-white text-xs">{name}</span>
          {active && <span className="ml-auto text-[9px] font-bold text-cyan-300">VALD</span>}
        </div>
        <p className="text-[10px] text-slate-300 leading-snug">{text}</p>
        {sub && <p className="text-[10px] text-slate-500 leading-snug mt-1">Leder vid: {sub}</p>}
      </button>
    );
  };

  return (
    <div className="space-y-4 text-xs">
      <div>
        <div className="font-bold text-slate-200 mb-1">Vem leder svaret?</div>
        <p className="text-[11px] text-slate-400 mb-2">
          På Auto väljer appen roll efter läget. Om du når en riskgräns tar Riskchefen alltid över, även om du låst en roll.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
          {roleCard('AUTO', '⚙️', 'Auto (rekommenderat)', 'Rätt specialist för situationen, automatiskt.')}
          {MENTOR_ROLES.map((r) => roleCard(r.id, r.icon, r.name, r.short, r.leadsWhen))}
        </div>
      </div>

      <div>
        <div className="font-bold text-slate-200 mb-1">Ton</div>
        <p className="text-[11px] text-slate-400 mb-2">Tonen ändrar bara hur mentorn låter, inte vad den vet eller hur långa svaren blir.</p>
        <div className="flex flex-wrap gap-2">
          {MENTOR_TONES.map((t) => {
            const active = tone === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => onChange({ roleLock, tone: t.id })}
                aria-pressed={active}
                title={t.short}
                className={`px-3 py-1.5 rounded-xl border transition text-left ${
                  active ? 'bg-amber-950/60 border-amber-500/70 text-amber-200' : 'bg-slate-950 border-slate-800 text-slate-300 hover:border-slate-600'
                }`}
              >
                <span className="font-bold">{t.name}</span>
                <span className="block text-[10px] text-slate-400">{t.short}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
