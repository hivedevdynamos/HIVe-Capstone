import { useEffect } from "react";
import { MapPin, Users, ChevronRight, X } from "lucide-react";

const DOH_DATA_TYPES = [
    {
        value: "province",
        label: "Distribution of HIV/AIDS cases by Province",
        hint: "Cases per province across a range of years, shown as a line chart.",
        icon: MapPin,
    },
    {
        value: "age_group",
        label: "Age Group and Sex Distribution of HIV/AIDS cases",
        hint: "Cases per age group, split by female and male, shown as a stacked bar chart.",
        icon: Users,
    },
];

function DOHDataTypeModal({ isOpen, onClose, onSelect }) {
    // Close on Esc
    useEffect(() => {
        if (!isOpen) return;
        const onKey = (e) => e.key === "Escape" && onClose();
        document.addEventListener("keydown", onKey);
        return () => document.removeEventListener("keydown", onKey);
    }, [isOpen, onClose]);

    if (!isOpen) return null;

    return (
        <div
            className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center
                bg-black/50 backdrop-blur-sm sm:p-4"
            onClick={onClose}
        >
            <div
                onClick={(e) => e.stopPropagation()}
                className="bg-white w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl
                    shadow-2xl overflow-hidden"
            >
                {/* Header */}
                <div className="relative overflow-hidden bg-linear-to-br from-[#A82222] via-brand to-[#5c1010]
                    text-white px-6 py-5">
                    {/* <div className="absolute -top-10 -right-10 w-36 h-36 rounded-full bg-white/10 blur-2xl" />
                    <button
                        onClick={onClose}
                        aria-label="Close"
                        className="absolute top-3.5 right-3.5 w-8 h-8 rounded-full bg-white/15
                            hover:bg-white/25 flex items-center justify-center transition"
                    >
                        <X className="w-4 h-4" />
                    </button> */}
                    <div className="relative pr-8">
                        <h3 className="text-lg font-bold leading-tight">Choose DOH Data Type</h3>
                        <p className="text-sm text-white/75 mt-1">
                            What kind of dataset are you adding?
                        </p>
                    </div>
                </div>

                {/* Options */}
                <div className="p-5 space-y-3">
                    {DOH_DATA_TYPES.map((type) => {
                        const Icon = type.icon;
                        return (
                            <button
                                key={type.value}
                                onClick={() => onSelect(type.value)}
                                className="group w-full flex items-start gap-4 text-left p-4 rounded-xl
                                    border border-line bg-white transition
                                    hover:border-brand hover:bg-tint/40
                                    focus:outline-none focus:ring-2 focus:ring-brand/30 focus:border-brand"
                            >
                                <span className="shrink-0 w-11 h-11 rounded-xl bg-tint text-brand
                                    flex items-center justify-center transition
                                    group-hover:bg-brand group-hover:text-white">
                                    <Icon className="w-5 h-5" />
                                </span>
                                <span className="flex-1 min-w-0">
                                    <span className="block text-sm font-semibold text-ink leading-snug">
                                        {type.label}
                                    </span>
                                    <span className="block text-xs text-ink-muted mt-1 leading-relaxed">
                                        {type.hint}
                                    </span>
                                </span>
                                <ChevronRight className="shrink-0 w-5 h-5 text-ink-faint mt-3
                                    transition group-hover:text-brand group-hover:translate-x-0.5" />
                            </button>
                        );
                    })}
                </div>

                {/* Cancel */}
                <div className="px-5 pb-5">
                    <button
                        onClick={onClose}
                        className="w-full h-11 rounded-xl border border-line text-ink-muted text-sm font-semibold
                            hover:bg-tint hover:text-brand hover:border-brand transition"
                    >
                        Cancel
                    </button>
                </div>
            </div>
        </div>
    );
}

export default DOHDataTypeModal;
