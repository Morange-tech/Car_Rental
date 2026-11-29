import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-[70svh] flex-col items-center justify-center bg-obsidian px-6 text-center">
      <p className="eyebrow">404 · Wrong turn</p>
      <h1 className="mt-3 font-display text-5xl font-medium text-alabaster sm:text-6xl">This road<br /><span className="italic text-champagne">leads nowhere.</span></h1>
      <p className="mt-4 max-w-sm text-sm text-alabaster/55">Even the finest drivers miss an exit. Let us guide you back to Berkeley Square.</p>
      <div className="mt-8 flex gap-3">
        <Link href="/" className="btn btn-primary !px-6 !py-3 text-[0.75rem] uppercase tracking-[0.2em]">Home</Link>
        <Link href="/fleet" className="btn btn-outline !px-6 !py-3 text-[0.75rem] uppercase tracking-[0.2em]">The fleet</Link>
      </div>
    </div>
  );
}
