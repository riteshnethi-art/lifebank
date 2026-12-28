import Link from "next/link";

export function DropMark({ className = "h-8 w-8" }: { className?: string }) {
  return <svg viewBox="0 0 40 48" className={className} aria-hidden="true"><path d="M20 2C16 11 4 23 4 32a16 16 0 0 0 32 0C36 23 24 11 20 2Z" fill="currentColor"/><path d="M12 32c1 5 4 7 8 8" fill="none" stroke="white" strokeOpacity=".65" strokeWidth="2.5" strokeLinecap="round"/></svg>;
}
export function Logo({ inverse = false }: { inverse?: boolean }) {
  return <Link href="/" className={`group inline-flex items-center gap-2.5 font-semibold tracking-[-0.03em] ${inverse ? "text-[#fff8ee]" : "text-[#241b1b]"}`} aria-label="LifeBank home"><DropMark className="h-7 w-7 text-[#df3b36] transition-transform duration-300 group-hover:-rotate-6"/><span className="text-[1.25rem]">lifebank<span className="text-[#df3b36]">.</span></span></Link>;
}
