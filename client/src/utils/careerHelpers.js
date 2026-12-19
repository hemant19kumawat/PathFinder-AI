export const STAGE_LABELS = {
  after_10th: 'After 10th',
  after_12th: 'After 12th',
  graduation: 'Graduation',
  post_graduation: 'Post-Graduation',
  skill_based: 'Skill-Based',
};

export function formatStage(stage) {
  return STAGE_LABELS[stage] || stage;
}

export function getDemandBadgeClasses(trend) {
  switch (trend) {
    case 'High Growth':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200/80';
    case 'Steady Demand':
      return 'bg-[#5B52F6]/10 text-[#5B52F6] border-[#5B52F6]/20';
    case 'Competitive / Selective':
      return 'bg-amber-50 text-amber-700 border-amber-200/80';
    default:
      return 'bg-slate-100 text-slate-700 border-slate-200';
  }
}
