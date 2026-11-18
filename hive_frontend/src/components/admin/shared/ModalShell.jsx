import { useEffect, useRef } from "react";

const SIZES = {
    md:   "sm:max-w-md",
    lg:   "sm:max-w-lg",
    "2xl": "sm:max-w-2xl",
};

// Tracks stacked modals so the page only unlocks scroll when the last one closes,
// and Esc only reaches the top one.
let openCount = 0;
const stack = [];

/**
 * Shared admin modal: gradient header, scrolling body, fixed footer,
 * bottom sheet on phones.
 *
 * Props:
 *  icon, title, subtitle, badge  - header content (badge is a node)
 *  onClose, busy                 - busy blocks dismissing while saving
 *  dismissible                   - backdrop click + Esc close it (leave false for forms
 *                                  so typed content is never lost by accident)
 *  size                          - "md" | "lg" | "2xl" (default "2xl")
 *  z                             - z-index class (default "z-[70]")
 *  onSubmit                      - renders the panel as a <form>
 *  footer                        - node; wrapped in the fixed footer bar
 */
function ModalShell({
    icon: Icon,
    title,
    subtitle,
    badge,
    onClose,
    busy = false,
    dismissible = false,
    size = "2xl",
    z = "z-[70]",
    onSubmit,
    footer,
    children,
}) {
    const latest = useRef({ onClose, busy, dismissible });
    latest.current = { onClose, busy, dismissible };

    useEffect(() => {
        const id = Symbol("modal");
        stack.push(id);
        openCount += 1;
        document.body.style.overflow = "hidden";

        const onKey = (e) => {
            if (e.key !== "Escape" || stack[stack.length - 1] !== id) return;
            const { onClose: close, busy: isBusy, dismissible: canDismiss } = latest.current;
            if (canDismiss && !isBusy) close();
        };
        document.addEventListener("keydown", onKey);

        return () => {
            document.removeEventListener("keydown", onKey);
            stack.splice(stack.indexOf(id), 1);
            openCount -= 1;
            if (openCount === 0) document.body.style.overflow = "";
        };
    }, []);

    const Panel = onSubmit ? "form" : "div";

    return (
        <div
            className={`fixed inset-0 ${z} flex items-end sm:items-center justify-center
                bg-black/50 backdrop-blur-sm px-3 pt-3 pb-6 sm:p-4`}
            onClick={dismissible && !busy ? onClose : undefined}
        >
            <Panel
                onSubmit={onSubmit}
                onClick={(e) => e.stopPropagation()}
                className={`bg-white w-full ${SIZES[size] || SIZES["2xl"]} max-h-[92dvh] sm:max-h-[90vh]
                    flex flex-col rounded-2xl shadow-2xl overflow-hidden`}
            >
                {/* Header (fixed) */}
                <div className="bg-linear-to-br from-[#A82222] via-brand to-[#5c1010] text-white px-6 py-5 shrink-0">
                    <div className="flex items-center gap-3">
                        {Icon && (
                            <span className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center shrink-0">
                                <Icon className="w-5 h-5" />
                            </span>
                        )}
                        <div className="min-w-0 flex-1">
                            <h2 className="text-lg font-bold leading-tight">{title}</h2>
                            {subtitle && (
                                <p className="text-xs text-white/75 mt-0.5 truncate">{subtitle}</p>
                            )}
                        </div>
                        {badge}
                    </div>
                </div>

                {/* Body (scrolls) */}
                <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">{children}</div>

                {/* Footer (fixed) */}
                {footer && (
                    <div className="shrink-0 border-t border-line bg-surface px-5 sm:px-6 py-4">
                        {footer}
                    </div>
                )}
            </Panel>
        </div>
    );
}

export default ModalShell;