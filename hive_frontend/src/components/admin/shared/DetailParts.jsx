/**
 * Shared building blocks for the admin detail pages.
 * tone: "brand" (red, community) | "clinic" (green)
 */

const TONES = {
    brand: {
        chip: "bg-tint text-brand",
        head: "text-brand",
        icon: "text-brand",
        box:  "border-line bg-surface/60",
        tile: "border-line",
        skel: "bg-tint",
    },
    clinic: {
        chip: "bg-[#e8f3eb] text-[#2d5016]",
        head: "text-[#2d5016]",
        icon: "text-[#2d5016]",
        box:  "border-[#dae8dd] bg-[#f9faf9]",
        tile: "border-[#dae8dd]",
        skel: "bg-[#e8f3eb]",
    },
};

export function Section({ icon: Icon, title, tone = "brand", children }) {
    const t = TONES[tone] || TONES.brand;
    return (
        <section className={`rounded-xl border p-4 sm:p-5 ${t.box}`}>
            <div className="flex items-center gap-2.5 mb-4">
                <span className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${t.chip}`}>
                    <Icon className="w-4 h-4" />
                </span>
                <h3 className={`text-sm font-bold uppercase tracking-wide ${t.head}`}>{title}</h3>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">{children}</div>
        </section>
    );
}

export function Field({ icon: Icon, label, value, sub, wide = false, tone = "brand" }) {
    const t = TONES[tone] || TONES.brand;
    return (
        <div className={`flex items-start gap-3 rounded-lg bg-white border px-3.5 py-3 ${t.tile} ${wide ? "sm:col-span-2" : ""}`}>
            <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${t.icon}`} />
            <div className="min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-wide text-ink-faint">{label}</p>
                <p className="text-sm font-semibold text-ink break-words whitespace-pre-wrap">{value}</p>
                {sub && <p className="text-xs text-ink-muted mt-0.5">{sub}</p>}
            </div>
        </div>
    );
}

export function DetailSkeleton({ tone = "brand" }) {
    const t = TONES[tone] || TONES.brand;
    return (
        <div className="bg-white rounded-xl border border-line shadow-sm p-5 animate-pulse space-y-5" aria-busy="true">
            <div className="flex items-center gap-4">
                <div className={`w-20 h-20 rounded-full ${t.skel}`} />
                <div className="space-y-2 flex-1">
                    <div className={`h-5 w-48 rounded ${t.skel}`} />
                    <div className={`h-3 w-28 rounded ${t.skel}`} />
                </div>
            </div>
            <div className={`h-32 rounded-xl opacity-60 ${t.skel}`} />
            <div className={`h-24 rounded-xl opacity-60 ${t.skel}`} />
        </div>
    );
}
