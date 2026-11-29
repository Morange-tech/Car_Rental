"use client";

import { Printer } from "lucide-react";

export function PrintButton() {
  return (
    <button onClick={() => window.print()} className="btn btn-primary !px-5 !py-2.5 text-[0.72rem] uppercase tracking-[0.2em] print:hidden">
      <Printer size={15} aria-hidden="true" /> Print / Save PDF
    </button>
  );
}
