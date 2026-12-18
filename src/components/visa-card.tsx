type VisaCardProps = {
  holder: string;
  product: string;
  last4: string;
  exp: string;
};

export function VisaCard({ holder, product, last4, exp }: VisaCardProps) {
  return (
    <article
      className="flex aspect-[1.586/1] w-full flex-col justify-between rounded-xl border border-ink-fg/15 bg-ink p-5 text-ink-fg shadow-panel sm:p-6"
      aria-label={`${product} ending in ${last4}`}
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Chip />
          <Contactless />
        </div>
        <p className="font-sans text-2xl font-semibold italic leading-none tracking-tight">VISA</p>
      </div>
      <p className="font-mono text-base tracking-wide sm:text-lg">•••• •••• •••• {last4}</p>
      <div className="flex items-end justify-between gap-4">
        <div className="min-w-0">
          <p className="text-xs text-ink-fg/75">{product}</p>
          <p className="truncate text-sm font-medium tracking-wide uppercase">{holder}</p>
        </div>
        <div className="text-right">
          <p className="text-xs text-ink-fg/75">Good thru</p>
          <p className="font-mono text-sm">{exp}</p>
        </div>
      </div>
    </article>
  );
}

function Chip() {
  return (
    <svg width="42" height="32" viewBox="0 0 42 32" aria-hidden="true">
      <rect x="0.5" y="0.5" width="41" height="31" rx="4" fill="var(--color-ink-fg)" />
      <path d="M0 11h42M0 21h42M14 0v32M28 0v32" stroke="var(--color-ink)" strokeOpacity="0.4" />
    </svg>
  );
}

function Contactless() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" className="text-ink-fg/80">
      <path
        d="M8.5 8.2a6 6 0 0 1 0 7.6"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <path
        d="M12 6a9 9 0 0 1 0 12"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <path
        d="M15.4 3.8a12 12 0 0 1 0 16.4"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}
