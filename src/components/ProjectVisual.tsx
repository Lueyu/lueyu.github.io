import "./project-visual.css";

export default function ProjectVisual({ slug }: { slug: string }) {
  if (slug === "agent-interview") {
    return (
      <div className="proj-visual proj-visual-interviewbuddy" aria-hidden="true">
        <svg viewBox="0 0 144 92" fill="none">
          <rect x="10" y="34" width="24" height="24" rx="7" fill="var(--surface)" stroke="var(--blue)" strokeWidth="1.5" />
          <circle cx="22" cy="46" r="4" fill="var(--accent)" />
          <path d="M34 46 H58 L78 24 H116" stroke="var(--ink)" strokeOpacity="0.32" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M58 46 L78 68 H116" stroke="var(--blue)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="58" cy="46" r="4.5" fill="var(--surface)" stroke="var(--accent)" strokeWidth="1.6" />
          <rect x="116" y="16" width="18" height="16" rx="5" fill="var(--surface)" stroke="var(--ink)" strokeOpacity="0.35" strokeWidth="1.3" />
          <rect x="116" y="60" width="18" height="16" rx="5" fill="var(--blue)" fillOpacity="0.22" stroke="var(--blue)" strokeWidth="1.5" />
          <path d="M121 68 l3 3 5-6" stroke="var(--blue)" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
    );
  }

  if (slug === "aidr") {
    return (
      <div className="proj-visual proj-visual-aidr" aria-hidden="true">
        <svg viewBox="0 0 116 74" fill="none">
          <circle cx="58" cy="37" r="29" stroke="var(--accent)" strokeOpacity="0.28" strokeDasharray="3 4" />
          <circle cx="58" cy="37" r="16" stroke="var(--accent)" strokeOpacity="0.6" />
          <path d="M58 37 L30 20 M58 37 L88 22 M58 37 L86 55 M58 37 L31 54" stroke="var(--ink)" strokeOpacity="0.24" strokeWidth="1.3" />
          <circle cx="30" cy="20" r="3.6" fill="var(--surface)" stroke="var(--ink)" strokeOpacity="0.52" strokeWidth="1.3" />
          <circle cx="88" cy="22" r="3.6" fill="var(--surface)" stroke="var(--ink)" strokeOpacity="0.52" strokeWidth="1.3" />
          <circle cx="86" cy="55" r="3.6" fill="var(--surface)" stroke="var(--ink)" strokeOpacity="0.52" strokeWidth="1.3" />
          <circle cx="31" cy="54" r="3.6" fill="var(--surface)" stroke="var(--ink)" strokeOpacity="0.52" strokeWidth="1.3" />
          <circle cx="58" cy="37" r="6" fill="var(--accent)" />
        </svg>
      </div>
    );
  }

  return (
    <div className="proj-visual proj-visual-squabble" aria-hidden="true">
      <svg viewBox="0 0 116 74" fill="none">
        <path d="M22 20 C38 20 44 37 58 37 M22 37 H58 M22 54 C38 54 44 37 58 37" stroke="var(--ink)" strokeOpacity="0.26" strokeWidth="1.4" />
        <line x1="66" y1="14" x2="66" y2="60" stroke="var(--accent)" strokeOpacity="0.65" strokeWidth="1.5" strokeDasharray="3 3" />
        <path d="M58 37 H80" stroke="var(--green)" strokeWidth="1.6" />
        <circle cx="22" cy="20" r="4.5" fill="var(--green)" />
        <circle cx="22" cy="37" r="4.5" fill="var(--muted)" />
        <circle cx="22" cy="54" r="4.5" fill="var(--accent)" />
        <rect x="80" y="25" width="18" height="24" rx="5" fill="var(--surface)" stroke="var(--green)" strokeWidth="1.5" />
      </svg>
    </div>
  );
}
