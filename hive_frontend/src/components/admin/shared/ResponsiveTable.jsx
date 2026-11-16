import { DS } from "../../../styles/adminDesignSystem.js";

/**
 * ResponsiveTable: DS table on md+ screens, card list on phones.
 * Desktop keeps the shared DS.table* styling, so it stays uniform
 * with every other admin page.
 *
 * Props:
 *  columns    - [{ header, cell: (row, rowNumber) => node, muted?: boolean }]
 *               (do NOT include the actions column here, use `action`)
 *  rows       - array of row objects
 *  getRowKey  - (row) => unique key
 *  startIndex - offset for row numbers ((page - 1) * pageSize), default 0
 *  action     - { header?, label, mobileLabel?, onClick: (row) => void }
 *               desktop: DS.btnView in the last column; phone: full-width button
 *  card       - phone card layout:
 *                 eyebrow?  (row, n) => node   small text above the title (e.g. "#1")
 *                 title     (row, n) => node
 *                 subtitle? (row, n) => node   under the title (e.g. a type badge)
 *                 badge?    (row) => node      top-right (e.g. status)
 *                 meta?     [{ label, render: (row) => node }]
 *                 metaCols? 2 | 3              columns for the meta grid (default 3)
 *  footer     - node rendered under the table/cards (e.g. pagination)
 *
 * Optional row behavior (all backward compatible):
 *  onRowClick   - (row) => void   desktop row and phone card are clickable
 *  getRowClass  - (row, i) => string   desktop <tr> classes; REPLACES the even/odd
 *                 striping when provided (use for read/unread shading, cursor, etc.)
 *  getCardClass - (row) => string   extra classes on the phone card
 */

const META_COLS = { 2: "grid-cols-2", 3: "grid-cols-3" };

function ResponsiveTable({
    columns,
    rows,
    getRowKey,
    startIndex = 0,
    action,
    card,
    footer,
    onRowClick,
    getRowClass,
    getCardClass,
}) {
    const metaCols = META_COLS[card?.metaCols] || META_COLS[3];

    return (
        <div className={DS.tableWrapper}>

            {/* Phone: card list */}
            <div className="md:hidden divide-y divide-line">
                {rows.map((row, i) => {
                    const n = startIndex + i + 1;
                    return (
                        <div
                            key={getRowKey(row)}
                            onClick={onRowClick ? () => onRowClick(row) : undefined}
                            className={`p-4 space-y-3 ${getCardClass ? getCardClass(row) : ""}`}
                        >
                            <div className="flex items-start justify-between gap-3">
                                <div className="min-w-0 space-y-1">
                                    {card.eyebrow && (
                                        <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-faint">
                                            {card.eyebrow(row, n)}
                                        </p>
                                    )}
                                    <div className="text-sm font-bold text-ink leading-snug">
                                        {card.title(row, n)}
                                    </div>
                                    {card.subtitle && <div>{card.subtitle(row, n)}</div>}
                                </div>
                                {card.badge && <div className="shrink-0">{card.badge(row)}</div>}
                            </div>

                            {card.meta?.length > 0 && (
                                <div className={`grid ${metaCols} gap-x-3 gap-y-2 text-xs`}>
                                    {card.meta.map((m) => (
                                        <div key={m.label} className={m.full ? "col-span-full" : undefined}>
                                            <p className="text-[10px] font-semibold uppercase tracking-wide text-ink-faint">
                                                {m.label}
                                            </p>
                                            <div className="text-ink-muted mt-0.5">{m.render(row)}</div>
                                        </div>
                                    ))}
                                </div>
                            )}

                            {action && (
                                <button
                                    onClick={(e) => { e.stopPropagation(); action.onClick(row); }}
                                    className="w-full h-10 rounded-xl bg-tint text-brand text-sm
                                        font-semibold hover:bg-tint-hover transition"
                                >
                                    {action.mobileLabel || action.label}
                                </button>
                            )}
                        </div>
                    );
                })}
            </div>

            {/* md+: standard DS table */}
            <div className={`${DS.tableScroll} hidden md:block`}>
                <table className={DS.table}>
                    <thead>
                        <tr className={DS.tableHeadRow}>
                            {columns.map((c) => (
                                <th key={c.header} className={DS.tableHeadCell}>{c.header}</th>
                            ))}
                            {action && (
                                <th className={DS.tableHeadCell}>{action.header || "ACTIONS"}</th>
                            )}
                        </tr>
                    </thead>
                    <tbody>
                        {rows.map((row, i) => {
                            const n = startIndex + i + 1;
                            return (
                                <tr
                                    key={getRowKey(row)}
                                    onClick={onRowClick ? () => onRowClick(row) : undefined}
                                    className={
                                        getRowClass
                                            ? getRowClass(row, i)
                                            : i % 2 === 0 ? DS.tableRowEven : DS.tableRowOdd
                                    }
                                >
                                    {columns.map((c) => (
                                        <td
                                            key={c.header}
                                            className={c.muted ? DS.tableCellMuted : DS.tableCell}
                                        >
                                            {c.cell(row, n)}
                                        </td>
                                    ))}
                                    {action && (
                                        <td className={DS.tableCell}>
                                            <button
                                                onClick={(e) => { e.stopPropagation(); action.onClick(row); }}
                                                className={DS.btnView}
                                            >
                                                {action.label}
                                            </button>
                                        </td>
                                    )}
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>

            {footer}
        </div>
    );
}

export default ResponsiveTable;