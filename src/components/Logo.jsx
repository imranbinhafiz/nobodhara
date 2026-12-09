import { Link } from 'react-router-dom'

/** A drop (dhara = stream) carrying a medical cross, over a gentle wave. */
export function LogoMark({ className = 'h-9 w-9' }) {
  return (
    <svg viewBox="0 0 36 36" className={className} aria-hidden="true">
      <rect width="36" height="36" rx="9" fill="#176B50" />
      <path d="M18 6c6.5 6.2 9 11.6 9 15.2A9 9 0 0 1 9 21.2C9 17.6 11.5 12.2 18 6z" fill="#E9F5EF" />
      <path d="M18 15v10M13 20h10" stroke="#176B50" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M5 31.5c4-2 7-2 11 0s7 2 15 0" stroke="#E9F5EF" strokeWidth="1.5" strokeLinecap="round" fill="none" opacity=".65" />
    </svg>
  )
}

export default function Logo({ light = false, to = '/' }) {
  return (
    <Link to={to} className="flex items-center gap-2.5" aria-label="Nobodhara home">
      <LogoMark />
      <span className="leading-none">
        <span className={`block font-display text-[1.55rem] font-semibold tracking-tight ${light ? 'text-white' : 'text-primary-dark'}`}>Nobodhara</span>
        <span className={`mt-1 block font-bengali text-[11px] font-medium tracking-wide ${light ? 'text-white/70' : 'text-muted-foreground'}`}>নবধারা · Pharmacy</span>
      </span>
    </Link>
  )
}
