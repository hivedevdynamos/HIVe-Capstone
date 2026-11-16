import { useState, useRef, useEffect } from "react";
import { ChevronDown, Check } from "lucide-react";

/**
 * Brand-styled dropdown for admin filters.
 *
 * Props:
 *  value     — current value ("" for "all")
 *  onChange  — (value) => void
 *  options   — [{ value, label }]  (first item is usually { value: "", label: "All Status" })
 *  ariaLabel — accessible name
 */
function FilterSelect({ value, onChange, options, ariaLabel }) {
    const [open, setOpen] = useState(false);
    const [active, setActive] = useState(-1);
    const ref = useRef(null);

    const selectedIndex = Math.max(0, options.findIndex((o) => o.value === value));
    const selected = options[selectedIndex];

    // close on outside click
    useEffect(() => {
        if (!open) return;
        const onDoc = (e) => {
            if (!ref.current?.contains(e.target)) setOpen(false);
        };
        document.addEventListener("mousedown", onDoc);
        return () => document.removeEventListener("mousedown", onDoc);
    }, [open]);

    const choose = (v) => {
        onChange(v);
        setOpen(false);
    };

    const openMenu = () => {
        setActive(selectedIndex);
        setOpen(true);
    };

    const onKeyDown = (e) => {
        if (e.key === "Escape") return setOpen(false);

        if (e.key === "ArrowDown") {
            e.preventDefault();
            if (!open) return openMenu();
            setActive((i) => Math.min(i + 1, options.length - 1));
        } else if (e.key === "ArrowUp") {
            e.preventDefault();
            if (!open) return openMenu();
            setActive((i) => Math.max(i - 1, 0));
        } else if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            if (open && active >= 0) choose(options[active].value);
            else openMenu();
        }
    };

    return (
        <div ref={ref} className="relative">
            <button
                type="button"
                aria-label={ariaLabel}
                aria-haspopup="listbox"
                aria-expanded={open}
                onClick={() => (open ? setOpen(false) : openMenu())}
                onKeyDown={onKeyDown}
                className={`w-full h-10 px-3 rounded-lg border bg-white text-sm text-ink
                    flex items-center justify-between gap-2 text-left transition
                    focus:outline-none focus:ring-2 focus:ring-brand/30
                    ${open ? "border-brand ring-2 ring-brand/30" : "border-line focus:border-brand"}`}
            >
                <span className="truncate">{selected?.label}</span>
                <ChevronDown
                    className={`w-4 h-4 text-brand shrink-0 transition-transform duration-200
                        ${open ? "rotate-180" : ""}`}
                />
            </button>

            {open && (
                <ul
                    role="listbox"
                    className="absolute z-30 mt-1.5 w-full min-w-[160px] bg-white border border-line
                        rounded-xl shadow-lg p-1.5 space-y-0.5"
                >
                    {options.map((opt, i) => {
                        const isSelected = opt.value === value;
                        return (
                            <li
                                key={opt.value || "all"}
                                role="option"
                                aria-selected={isSelected}
                                onMouseEnter={() => setActive(i)}
                                onClick={() => choose(opt.value)}
                                className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg
                                    text-sm cursor-pointer transition-colors
                                    ${isSelected ? "text-brand font-semibold" : "text-ink"}
                                    ${active === i ? "bg-tint" : ""}`}
                            >
                                {opt.label}
                                {isSelected && <Check className="w-4 h-4 text-brand shrink-0" />}
                            </li>
                        );
                    })}
                </ul>
            )}
        </div>
    );
}

export default FilterSelect;