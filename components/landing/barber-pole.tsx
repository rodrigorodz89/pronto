// Barber-pole stripe (red / white / blue) — animated divider and small badge.
export function PoleStripe({ className = '', height = 10 }: { className?: string; height?: number }) {
  return (
    <div
      aria-hidden
      className={`landing-pole w-full ${className}`}
      style={{ height }}
    />
  )
}

export function PoleIcon({ className = '' }: { className?: string }) {
  return (
    <span aria-hidden className={`relative inline-flex flex-col items-center ${className}`}>
      <span className="h-1.5 w-4 rounded-t-full bg-[#C8A04A]" />
      <span className="landing-pole-v h-6 w-3 border-x border-[#14110F]/40" />
      <span className="h-1.5 w-4 rounded-b-full bg-[#C8A04A]" />
    </span>
  )
}
