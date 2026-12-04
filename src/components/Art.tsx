/** Original doodles for this app. */

export const Sun = ({ size = 110 }: { size?: number }) => (
  <svg className="spin" aria-hidden="true" width={size} height={size} viewBox="0 0 120 120">
    <g stroke="#FFC94D" strokeWidth="5" strokeLinecap="round">
      <path d="M60 6v14M60 100v14M6 60h14M100 60h14M22 22l10 10M88 88l10 10M22 98l10-10M88 32l10-10" />
    </g>
    <circle cx="60" cy="60" r="26" fill="#FFD96A" />
  </svg>
);

export const RainCloud = ({ size = 110 }: { size?: number }) => (
  <svg aria-hidden="true" width={size} height={size * 0.8} viewBox="0 0 80 64">
    <path d="M18 40a12 12 0 0 1 2-23.8A16 16 0 0 1 50 12a12 12 0 0 1 14 10 10 10 0 0 1-2 18z" fill="#FFFFFF" stroke="#8AA3B5" strokeWidth="2" />
    <g stroke="#6E98C9" strokeWidth="3" strokeLinecap="round"><path d="M26 48l-3 8M40 48l-3 8M54 48l-3 8" /></g>
  </svg>
);

const Cloud = ({ w }: { w: number }) => (
  <svg width={w} height={w / 2} viewBox="0 0 64 32"><path d="M14 28a10 10 0 0 1 2-19.8A13 13 0 0 1 40 6a10 10 0 0 1 12 8 8 8 0 0 1-2 14z" fill="#FFFFFF" /></svg>
);

/** T-shirt and trousers on a line, swaying; happy, sleepy (slow) or worried (rain). */
export function Clothesline({ mood = "happy" }: { mood?: "happy" | "meh" | "sad" }) {
  const mouth = mood === "happy" ? "M30 41q3 3 6 0" : mood === "meh" ? "M30 42h6" : "M30 43q3-3 6 0";
  return (
    <svg aria-hidden="true" width="120" height="84" viewBox="0 0 120 84">
      <path d="M0 8 Q60 22 120 8" fill="none" stroke="#8AA3B5" strokeWidth="2" />
      <g className="sway">
        <path d="M22 12l-12 8 4 8 6-3v30h28V25l6 3 4-8-12-8q-6 6-12 0z" fill="#FF9EB1" stroke="#2B2420" strokeWidth="2" strokeLinejoin="round" />
        <circle cx="28" cy="36" r="1.8" fill="#2B2420" />
        <circle cx="38" cy="36" r="1.8" fill="#2B2420" />
        <path d={mouth} fill="none" stroke="#2B2420" strokeWidth="1.8" strokeLinecap="round" />
      </g>
      <g className="sway" style={{ animationDelay: ".6s" }}>
        <path d="M70 14h26v18l-4 40h-7l-2-28-2 28h-7l-4-40z" fill="#9ED9C6" stroke="#2B2420" strokeWidth="2" strokeLinejoin="round" />
      </g>
    </svg>
  );
}

export function SkyBackground() {
  return (
    <div className="cute-bg" aria-hidden="true">
      <span className="c-drift" style={{ top: "12%", left: "58%" }}><Cloud w={80} /></span>
      <span className="c-drift" style={{ top: "52%", left: "-5%", animationDelay: "3s" }}><Cloud w={66} /></span>
      <span className="c-drift" style={{ top: "80%", left: "70%", animationDelay: "5s" }}><Cloud w={56} /></span>
    </div>
  );
}

export const BackIcon = () => (
  <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M15 18l-6-6 6-6" /></svg>
);
export const PinIcon = () => (
  <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#1F6FB2" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /></svg>
);
