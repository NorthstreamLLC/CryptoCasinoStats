import Link from "next/link";
import { PartnerCards } from "@/components/PartnerCards";
import { CasinoMark } from "@/components/CasinoMark";
import type { CasinoProfileData } from "@/lib/casino-profile";

export function Compare({ p }: { p: CasinoProfileData }) {
  return (
    <>
      {p.pairs.length > 0 && (
        <div className="mb-8">
          <h3 className="text-sm font-semibold text-text-secondary">Head to head</h3>
          <ul className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {p.pairs.map((x) => (
              <li key={x.path} className="min-w-0">
                <Link href={x.path} className="ccs-card ccs-lift flex items-center gap-3 px-4 py-3">
                  <CasinoMark slug={x.other.slug} name={x.other.name} mono={x.other.mono} size={28} className="rounded-lg" />
                  <span className="min-w-0 truncate text-sm font-semibold text-text-primary">
                    {p.o.name} vs {x.other.name}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
      <PartnerCards cards={p.alternatives} placement="profile-compare" />
    </>
  );
}
