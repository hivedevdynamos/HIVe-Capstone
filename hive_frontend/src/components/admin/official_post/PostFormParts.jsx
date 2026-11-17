import { Plus, Trash2 } from "lucide-react";

// Shared form pieces for the Official / Prevention post modals

export const FIELD_LABEL =
    "block text-[11px] font-bold uppercase tracking-widest text-brand";

export const FIELD_INPUT =
    "w-full h-10 px-3 rounded-lg border border-line bg-white text-sm text-ink " +
    "placeholder:text-ink-faint focus:outline-none focus:ring-2 focus:ring-brand/30 " +
    "focus:border-brand transition disabled:opacity-60";

export const FIELD_TEXTAREA =
    "w-full px-3 py-2 rounded-lg border border-line bg-white text-sm text-ink resize-none " +
    "placeholder:text-ink-faint focus:outline-none focus:ring-2 focus:ring-brand/30 " +
    "focus:border-brand transition disabled:opacity-60";

export const BTN_SAVE =
    "h-10 px-6 rounded-lg bg-brand text-white text-sm font-semibold hover:bg-brand-dark " +
    "transition inline-flex items-center justify-center gap-2 " +
    "disabled:opacity-50 disabled:cursor-not-allowed";

export const BTN_CANCEL =
    "h-10 px-5 rounded-lg border border-line bg-white text-ink-muted text-sm font-semibold " +
    "hover:bg-tint hover:text-brand hover:border-brand transition disabled:opacity-50";

export function FormField({ label, right, hint, children }) {
    return (
        <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
                <label className={FIELD_LABEL}>{label}</label>
                {right}
            </div>
            {children}
            {hint}
        </div>
    );
}

export function Hint({ children, tone = "muted" }) {
    const color = tone === "error" ? "text-red-600" : "text-ink-muted";
    return <p className={`text-xs ${color}`}>{children}</p>;
}

export function ErrorBox({ message }) {
    if (!message) return null;
    return (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2">
            <p className="text-xs text-red-700">{message}</p>
        </div>
    );
}

/**
 * Content lines editor.
 *  values   - array of strings
 *  onChange - (index, value) => void
 *  onAdd    - () => void
 *  onDelete - (index) => void
 */
export function LineEditor({ values, onChange, onAdd, onDelete, disabled }) {
    return (
        <div className="space-y-3">
            <label className={FIELD_LABEL}>Post Content</label>

            {values.map((value, index) => (
                <div key={index} className="rounded-xl border border-line bg-surface/60 p-3 space-y-2">
                    <div className="flex items-center justify-between">
                        <span className="rounded-md bg-tint px-2.5 py-1 text-[11px] font-bold text-brand">
                            LINE {index + 1}
                        </span>
                        <button
                            type="button"
                            onClick={() => onDelete(index)}
                            disabled={values.length === 1 || disabled}
                            title="Delete line"
                            aria-label={`Delete line ${index + 1}`}
                            className="p-1.5 rounded-lg text-ink-faint hover:bg-tint hover:text-red-600
                                transition disabled:opacity-30 disabled:cursor-not-allowed"
                        >
                            <Trash2 className="w-4 h-4" />
                        </button>
                    </div>
                    <textarea
                        value={value}
                        onChange={(e) => onChange(index, e.target.value)}
                        placeholder="Write text here..."
                        rows={3}
                        disabled={disabled}
                        className={FIELD_TEXTAREA}
                    />
                </div>
            ))}

            <button
                type="button"
                onClick={onAdd}
                disabled={disabled}
                className="h-9 px-4 rounded-lg border border-brand text-brand text-sm font-semibold
                    hover:bg-tint transition inline-flex items-center gap-2 disabled:opacity-50"
            >
                <Plus className="w-4 h-4" />
                Another Line
            </button>
        </div>
    );
}