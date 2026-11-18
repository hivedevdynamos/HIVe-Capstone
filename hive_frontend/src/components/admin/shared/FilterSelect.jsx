import { useState, useRef, useEffect } from "react";
import { ChevronDown, Check } from "lucide-react";

/**
 * Brand-styled dropdown for admin filters and form fields.
 *
 * Props:
 *  value     - current value ("" for "all" / "nothing selected")
 *  onChange  - (value) => void
 *  options   - [{ value, label, disabled? }]  (first item is usually { value: "", label: "All Status" })
 *  ariaLabel - accessible name
 *  disabled  - disables the whole control (default false)
 *  menuUp    - open the menu above the field, for fields at the bottom of a
 *              scrolling form so the menu isn't cut off (default false)
 */
function FilterSelect({ value, onChange, options, ariaLabel, disabled = false, menuUp = false }) {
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

    // close if the field becomes disabled while open
    useEffect(() => {
        if (disabled) setOpen(false);
    }, [disabled]);

    const pick = (i) => {
        const opt = options[i];
        if (!opt || opt.disabled) return;
        onChange(opt.value);
        setOpen(false);
    };

    const openMenu = () => {
        if (disabled) return;
        setActive(selectedIndex);
        setOpen(true);
    };

    const onKeyDown = (e) => {
        if (e.key === "Escape") {
            if (open) e.stopPropagation();
            return setOpen(false);
        }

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
            if (open && active >= 0) pick(active);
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
                disabled={disabled}
                onClick={() => (open ? setOpen(false) : openMenu())}
                onKeyDown={onKeyDown}
                className={`w-full h-10 px-3 rounded-lg border bg-white text-sm text-ink
                    flex items-center justify-between gap-2 text-left transition
                    focus:outline-none focus:ring-2 focus:ring-brand/30
                    disabled:opacity-60 disabled:cursor-not-allowed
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
                    className={`absolute z-30 w-full min-w-[160px] max-h-64 overflow-y-auto bg-white
                        border border-line rounded-xl shadow-lg p-1.5 space-y-0.5
                        ${menuUp ? "bottom-full mb-1.5" : "mt-1.5"}`}
                >
                    {options.map((opt, i) => {
                        const isSelected = opt.value === value;
                        return (
                            <li
                                key={opt.value || "all"}
                                role="option"
                                aria-selected={isSelected}
                                aria-disabled={opt.disabled || undefined}
                                onMouseEnter={() => !opt.disabled && setActive(i)}
                                onClick={() => pick(i)}
                                className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg
                                    text-sm transition-colors
                                    ${opt.disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}
                                    ${isSelected ? "text-brand font-semibold" : "text-ink"}
                                    ${active === i && !opt.disabled ? "bg-tint" : ""}`}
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