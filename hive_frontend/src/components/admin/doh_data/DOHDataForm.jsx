import { useState, useEffect } from "react";
import { Upload, X, Pencil, AlertCircle, ArrowLeft } from "lucide-react";
import { DS } from "../../../styles/adminDesignSystem.js";
import dohDataService from "../../../services/admin/dohDataService.js";
import ConfirmModal from "../shared/ConfirmModal.jsx";
import FilterSelect from "../shared/FilterSelect.jsx";

// ── Constants ─────────────────────────────────────────────────────────────────

const DEFAULT_PROVINCES = ["Bohol Province", "Cebu Province", "Unknown"];

const DEFAULT_AGE_GROUPS = [
    "<15", "15-24", "25-34", "35-49", "50 & older", "Unknown"
];

const SOURCE_OPTIONS = [
    { value: "DOH-REASU", label: "DOH - REASU" },
];

const TYPE_BADGE = {
    province:  "inline-flex items-center bg-[#dbeafe] text-[#1e40af] px-2.5 py-1 rounded-full text-xs font-semibold",
    age_group: "inline-flex items-center bg-[#f3e8ff] text-[#6b21a8] px-2.5 py-1 rounded-full text-xs font-semibold",
};

const formLabel =
    "block text-xs font-semibold text-ink-muted mb-1.5";
const formInput =
    "w-full h-10 px-3 rounded-lg border border-line bg-white text-sm text-ink " +
    "placeholder:text-ink-faint focus:outline-none focus:ring-2 focus:ring-brand/30 " +
    "focus:border-brand transition";
const cellInput =
    "w-24 h-9 bg-white border border-brand px-2 rounded-md text-sm " +
    "focus:outline-none focus:ring-2 focus:ring-brand/30";
const cellDisplay =
    "inline-block min-w-[4rem] px-2.5 py-1 rounded-md border border-transparent bg-white/70 " +
    "tabular-nums cursor-text hover:border-brand/40 hover:bg-white transition";

// ── Helpers ───────────────────────────────────────────────────────────────────

function getYearsFromRange(startDate, endDate) {
    if (!startDate || !endDate) return [];
    const startYear = new Date(startDate).getFullYear();
    const endYear   = new Date(endDate).getFullYear();
    if (startYear > endYear) return [];
    return Array.from(
        { length: endYear - startYear + 1 },
        (_, i) => startYear + i
    );
}

function initAgeGroupRows(ageGroups) {
    return ageGroups.map((ag) => ({
        age_group: ag,
        female:    0,
        male:      0,
    }));
}

function SectionTitle({ children, hint }) {
    return (
        <div className="mb-3">
            <div className="flex items-center gap-2">
                <span className="w-1 h-4 rounded-full bg-brand" />
                <h3 className="text-xs font-bold text-brand uppercase tracking-widest">
                    {children}
                </h3>
            </div>
            {hint && <p className="text-xs text-ink-faint mt-1 pl-3">{hint}</p>}
        </div>
    );
}

// ── Component ─────────────────────────────────────────────────────────────────

function DOHDataForm({ type, dataset, onBack, onSuccess }) {
    const isEdit = Boolean(dataset);

    // ── Shared fields ─────────────────────────────────────────────────────────
    const [title,        setTitle]        = useState("");
    const [startDate,    setStartDate]    = useState("");
    const [endDate,      setEndDate]      = useState("");
    const [source,       setSource]       = useState("DOH-REASU");
    const [proofFile,    setProofFile]    = useState(null);
    const [proofName,    setProofName]    = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error,        setError]        = useState(null);
    const [showArchiveModal, setShowArchiveModal] = useState(false);
    const [isArchiving,      setIsArchiving]      = useState(false);

    // ── Province table state ──────────────────────────────────────────────────
    const [provinces,     setProvinces]     = useState(DEFAULT_PROVINCES);
    const [cells,         setCells]         = useState({});
    const [editingCell,   setEditingCell]   = useState(null);
    const [editingHeader, setEditingHeader] = useState(null);

    // ── Age group table state ─────────────────────────────────────────────────
    const [ageRows, setAgeRows] = useState(initAgeGroupRows(DEFAULT_AGE_GROUPS));

    // ── Derived years ─────────────────────────────────────────────────────────
    const years = getYearsFromRange(startDate, endDate);

    // ── Derived status ────────────────────────────────────────────────────────
    const datasetStatus = type === "province"
        ? dataset?.case_prov_status
        : dataset?.case_ag_status;

    // ── Populate form when editing ────────────────────────────────────────────
    useEffect(() => {
        if (!isEdit || !dataset) return;

        if (type === "province") {
            setTitle(dataset.case_prov_title       || "");
            setStartDate(dataset.case_prov_start_date || "");
            setEndDate(dataset.case_prov_end_date     || "");
            setSource(dataset.case_prov_source       || "DOH-REASU");
            setProofName(dataset.proof               || "");

            const existingRows = dataset.rows || [];
            const locationSet  = [...new Set(existingRows.map((r) => r.per_prov_location))];
            const cols         = locationSet.length > 0 ? locationSet : DEFAULT_PROVINCES;
            setProvinces(cols);

            const rebuilt    = {};
            const derivedYears = getYearsFromRange(
                dataset.case_prov_start_date,
                dataset.case_prov_end_date
            );
            derivedYears.forEach((year) => {
                cols.forEach((loc, colIdx) => {
                    const match = existingRows.find(
                        (r) => r.per_prov_year === year && r.per_prov_location === loc
                    );
                    rebuilt[`${year}-${colIdx}`] = match ? match.per_prov_cases : 0;
                });
            });
            setCells(rebuilt);

        } else {
            setTitle(dataset.case_ag_title       || "");
            setStartDate(dataset.case_ag_start_date || "");
            setEndDate(dataset.case_ag_end_date     || "");
            setSource(dataset.case_ag_source       || "DOH-REASU");
            setProofName(dataset.proof             || "");

            const existingRows = dataset.rows || [];
            const rebuilt = DEFAULT_AGE_GROUPS.map((ag) => {
                const match = existingRows.find((r) => r.per_ag_age_group === ag);
                return {
                    age_group: ag,
                    female:    match ? match.per_ag_female : 0,
                    male:      match ? match.per_ag_male   : 0,
                };
            });
            setAgeRows(rebuilt);
        }
    }, [isEdit, dataset, type]);

    // ── Re-init province cells when dates change (add mode only) ─────────────
    useEffect(() => {
        if (type !== "province" || isEdit) return;
        if (years.length === 0) { setCells({}); return; }
        setCells((prev) => {
            const next = {};
            years.forEach((year) => {
                provinces.forEach((_, colIdx) => {
                    const key = `${year}-${colIdx}`;
                    next[key] = prev[key] ?? 0;
                });
            });
            return next;
        });
    }, [startDate, endDate]);

    // ── Cell editing ──────────────────────────────────────────────────────────
    const getCellValue = (year, colIdx) => cells[`${year}-${colIdx}`] ?? 0;

    const commitCell = (year, colIdx, value) => {
        const parsed = parseInt(value, 10);
        setCells((prev) => ({
            ...prev,
            [`${year}-${colIdx}`]: isNaN(parsed) ? 0 : parsed,
        }));
        setEditingCell(null);
    };

    const commitHeader = (colIdx, value) => {
        setProvinces((prev) => {
            const next = [...prev];
            next[colIdx] = value || `Province ${colIdx + 1}`;
            return next;
        });
        setEditingHeader(null);
    };

    // ── Age group cell editing ────────────────────────────────────────────────
    const updateAgeRow = (rowIdx, field, value) => {
        const parsed = parseInt(value, 10);
        setAgeRows((prev) => {
            const next = [...prev];
            next[rowIdx] = {
                ...next[rowIdx],
                [field]: isNaN(parsed) ? 0 : parsed,
            };
            return next;
        });
    };

    // ── Build rows payload ────────────────────────────────────────────────────
    const buildProvinceRows = () => {
        const rows = [];
        years.forEach((year) => {
            provinces.forEach((location, colIdx) => {
                rows.push({
                    location,
                    year,
                    cases: getCellValue(year, colIdx),
                });
            });
        });
        return rows;
    };

    const buildAgeGroupRows = () =>
        ageRows.map((r) => ({
            age_group: r.age_group,
            female:    r.female,
            male:      r.male,
        }));

    // ── Submit ────────────────────────────────────────────────────────────────
    const handleSubmit = async () => {
        setError(null);

        if (!title.trim()) return setError("Title is required.");
        if (!startDate)    return setError("Start date is required.");
        if (!endDate)      return setError("End date is required.");
        if (!source)       return setError("Source is required.");
        if (years.length === 0)
            return setError("End date must be after or equal to start date.");

        const formData = new FormData();
        formData.append("title",      title);
        formData.append("start_date", startDate);
        formData.append("end_date",   endDate);
        formData.append("source",     source);

        if (type === "province") {
            formData.append("rows", JSON.stringify(buildProvinceRows()));
        } else {
            formData.append("rows", JSON.stringify(buildAgeGroupRows()));
        }
        if (proofFile) formData.append("proof_file", proofFile);

        setIsSubmitting(true);
        try {
            if (type === "province") {
                if (isEdit) {
                    await dohDataService.updateProvinceData(dataset.case_prov_id, formData);
                } else {
                    await dohDataService.addProvinceData(formData);
                }
            } else {
                if (isEdit) {
                    await dohDataService.updateAgeGroupData(dataset.case_ag_id, formData);
                } else {
                    await dohDataService.addAgeGroupData(formData);
                }
            }
            onSuccess();
        } catch (err) {
            setError(err.response?.data?.error || "Failed to save data. Please try again.");
        } finally {
            setIsSubmitting(false);
        }
    };

    // ── Archive ───────────────────────────────────────────────────────────────
    const handleArchive = async () => {
        setIsArchiving(true);
        try {
            if (type === "province") {
                await dohDataService.archiveProvinceData(dataset.case_prov_id);
            } else {
                await dohDataService.archiveAgeGroupData(dataset.case_ag_id);
            }
            onSuccess();
        } catch (err) {
            setError(err.response?.data?.error || "Failed to archive dataset.");
        } finally {
            setIsArchiving(false);
            setShowArchiveModal(false);
        }
    };

    // ── Render ────────────────────────────────────────────────────────────────
    const datasetTitle = type === "province"
        ? dataset?.case_prov_title
        : dataset?.case_ag_title;

    const typeLabel   = type === "province" ? "Province" : "Age Group";
    const totalFemale = ageRows.reduce((s, r) => s + r.female, 0);
    const totalMale   = ageRows.reduce((s, r) => s + r.male, 0);

    return (
        <>
            <div className={`${DS.card} p-4 sm:p-6`}>

                {/* Header row */}
                <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
                    <div className="flex flex-wrap items-center gap-2.5">
                        <h2 className="text-lg font-bold text-brand">
                            {isEdit ? "Update Data" : "Add Data"}
                        </h2>
                        <span className={TYPE_BADGE[type]}>{typeLabel}</span>
                        {isEdit && datasetStatus === "active" && (
                            <span className="bg-[#317C40] text-white px-3 py-1 rounded-full text-xs font-semibold">
                                Active
                            </span>
                        )}
                    </div>
                    <button onClick={onBack} className={DS.btnOutline}>
                        <ArrowLeft className="w-4 h-4" /> Back
                    </button>
                </div>

                {/* Error */}
                {error && (
                    <div
                        role="alert"
                        className="mb-5 flex items-start gap-2.5 bg-red-50 border border-red-200
                            text-red-600 text-sm px-4 py-3 rounded-lg"
                    >
                        <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                        <span>{error}</span>
                    </div>
                )}

                {/* ── Dataset details ───────────────────────────────────────── */}
                <section className="mb-7">
                    <SectionTitle>Dataset Details</SectionTitle>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-x-5 gap-y-4">

                        {/* Title */}
                        <div>
                            <label className={formLabel}>Title</label>
                            <input
                                type="text"
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                                placeholder={
                                    type === "province"
                                        ? "Distribution of HIV/AIDS cases by Province"
                                        : "Age Group and Sex Distribution of HIV/AIDS cases"
                                }
                                className={formInput}
                            />
                        </div>

                        {/* Source */}
                        <div>
                            <label className={formLabel}>Source</label>
                            <FilterSelect
                                value={source}
                                onChange={setSource}
                                options={SOURCE_OPTIONS}
                                ariaLabel="Source"
                            />
                        </div>

                        {/* Timeline */}
                        <div>
                            <label className={formLabel}>Timeline</label>
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <span className="block text-[10px] font-semibold uppercase tracking-wide text-ink-faint mb-1">
                                        Start
                                    </span>
                                    <input
                                        type="date"
                                        value={startDate}
                                        onChange={(e) => setStartDate(e.target.value)}
                                        className={formInput}
                                        aria-label="Start date"
                                    />
                                </div>
                                <div>
                                    <span className="block text-[10px] font-semibold uppercase tracking-wide text-ink-faint mb-1">
                                        End
                                    </span>
                                    <input
                                        type="date"
                                        value={endDate}
                                        onChange={(e) => setEndDate(e.target.value)}
                                        className={formInput}
                                        aria-label="End date"
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Proof upload */}
                        <div>
                            <label className={formLabel}>
                                Source Document{" "}
                                <span className="text-ink-faint font-normal">(optional)</span>
                            </label>
                            {proofName && !proofFile && (
                                <p className="text-xs text-ink-muted mb-1.5 truncate">
                                    Current: {proofName.split("/").pop()}
                                </p>
                            )}
                            <div className="flex items-center gap-2">
                                <label
                                    className="flex-1 min-w-0 flex items-center gap-3 px-3 py-2 rounded-lg
                                        border border-dashed border-line bg-white cursor-pointer transition
                                        hover:border-brand hover:bg-tint/40"
                                >
                                    <span className="shrink-0 w-8 h-8 rounded-lg bg-tint text-brand
                                        flex items-center justify-center">
                                        <Upload className="w-4 h-4" />
                                    </span>
                                    <span className="min-w-0">
                                        <span className="block text-sm font-semibold text-ink truncate">
                                            {proofFile ? proofFile.name : "Choose a file"}
                                        </span>
                                        <span className="block text-[11px] text-ink-faint">
                                            PDF, DOC, DOCX, JPG, PNG or WEBP
                                        </span>
                                    </span>
                                    <input
                                        type="file"
                                        accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.webp"
                                        className="hidden"
                                        onChange={(e) => setProofFile(e.target.files[0] || null)}
                                    />
                                </label>
                                {proofFile && (
                                    <button
                                        type="button"
                                        onClick={() => setProofFile(null)}
                                        aria-label="Remove selected file"
                                        className="shrink-0 w-9 h-9 rounded-lg flex items-center justify-center
                                            text-ink-faint hover:text-brand hover:bg-tint transition"
                                    >
                                        <X className="w-4 h-4" />
                                    </button>
                                )}
                            </div>
                        </div>
                    </div>
                </section>

                {/* ── Province Table ────────────────────────────────────────── */}
                {type === "province" && (
                    <section className="mb-7">
                        <SectionTitle hint="Tap a number to edit it, or a province name to rename it.">
                            Cases per Year
                        </SectionTitle>

                        {years.length === 0 ? (
                            <p className="text-sm text-ink-faint text-center py-8 border border-dashed border-line rounded-xl">
                                Enter a valid start and end date to generate the table.
                            </p>
                        ) : (
                            <div className="rounded-xl border border-line overflow-hidden">
                                <div className={DS.tableScroll}>
                                    <table className={DS.table}>
                                        <thead>
                                            <tr className={DS.tableHeadRow}>
                                                <th className={DS.tableHeadCell}>Year</th>
                                                {provinces.map((prov, colIdx) => (
                                                    <th key={colIdx} className={DS.tableHeadCell}>
                                                        {editingHeader === colIdx ? (
                                                            <input
                                                                autoFocus
                                                                defaultValue={prov}
                                                                className="w-full min-w-[120px] bg-white text-ink px-2 py-1 rounded-md text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-brand/30"
                                                                onBlur={(e) => commitHeader(colIdx, e.target.value)}
                                                                onKeyDown={(e) => {
                                                                    if (e.key === "Enter")  commitHeader(colIdx, e.target.value);
                                                                    if (e.key === "Escape") setEditingHeader(null);
                                                                }}
                                                            />
                                                        ) : (
                                                            <span
                                                                className="inline-flex items-center gap-1.5 cursor-pointer hover:underline"
                                                                title="Click to rename"
                                                                onClick={() => setEditingHeader(colIdx)}
                                                            >
                                                                {prov}
                                                                <Pencil className="w-3 h-3 opacity-60" />
                                                            </span>
                                                        )}
                                                    </th>
                                                ))}
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {years.map((year, rowIdx) => (
                                                <tr
                                                    key={year}
                                                    className={rowIdx % 2 === 0 ? DS.tableRowEven : DS.tableRowOdd}
                                                >
                                                    <td className={`${DS.tableCell} font-semibold`}>
                                                        {year}
                                                    </td>
                                                    {provinces.map((_, colIdx) => {
                                                        const key = `${year}-${colIdx}`;
                                                        return (
                                                            <td
                                                                key={colIdx}
                                                                className={DS.tableCell}
                                                                onClick={() => setEditingCell({ key })}
                                                            >
                                                                {editingCell?.key === key ? (
                                                                    <input
                                                                        autoFocus
                                                                        type="number"
                                                                        inputMode="numeric"
                                                                        min="0"
                                                                        defaultValue={getCellValue(year, colIdx)}
                                                                        className={cellInput}
                                                                        onBlur={(e) => commitCell(year, colIdx, e.target.value)}
                                                                        onKeyDown={(e) => {
                                                                            if (e.key === "Enter")  commitCell(year, colIdx, e.target.value);
                                                                            if (e.key === "Escape") setEditingCell(null);
                                                                        }}
                                                                    />
                                                                ) : (
                                                                    <span className={cellDisplay}>
                                                                        {getCellValue(year, colIdx).toLocaleString()}
                                                                    </span>
                                                                )}
                                                            </td>
                                                        );
                                                    })}
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        )}
                    </section>
                )}

                {/* ── Age Group Table ───────────────────────────────────────── */}
                {type === "age_group" && (
                    <section className="mb-7">
                        <SectionTitle hint="Tap a number to edit it.">
                            Cases by Age Group and Sex
                        </SectionTitle>

                        <div className="rounded-xl border border-line overflow-hidden">
                            <div className={DS.tableScroll}>
                                <table className={DS.table}>
                                    <thead>
                                        <tr className={DS.tableHeadRow}>
                                            <th className={DS.tableHeadCell}>Age Group</th>
                                            <th className={DS.tableHeadCell}>Female</th>
                                            <th className={DS.tableHeadCell}>Male</th>
                                            <th className={DS.tableHeadCell}>Total</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {ageRows.map((row, rowIdx) => (
                                            <tr
                                                key={row.age_group}
                                                className={rowIdx % 2 === 0 ? DS.tableRowEven : DS.tableRowOdd}
                                            >
                                                <td className={`${DS.tableCell} font-semibold`}>
                                                    {row.age_group}
                                                </td>
                                                {["female", "male"].map((field) => (
                                                    <td
                                                        key={field}
                                                        className={DS.tableCell}
                                                        onClick={() => setEditingCell({ key: `${rowIdx}-${field}` })}
                                                    >
                                                        {editingCell?.key === `${rowIdx}-${field}` ? (
                                                            <input
                                                                autoFocus
                                                                type="number"
                                                                inputMode="numeric"
                                                                min="0"
                                                                defaultValue={row[field]}
                                                                className={cellInput}
                                                                onBlur={(e) => {
                                                                    updateAgeRow(rowIdx, field, e.target.value);
                                                                    setEditingCell(null);
                                                                }}
                                                                onKeyDown={(e) => {
                                                                    if (e.key === "Enter") {
                                                                        updateAgeRow(rowIdx, field, e.target.value);
                                                                        setEditingCell(null);
                                                                    }
                                                                    if (e.key === "Escape") setEditingCell(null);
                                                                }}
                                                            />
                                                        ) : (
                                                            <span className={cellDisplay}>
                                                                {row[field].toLocaleString()}
                                                            </span>
                                                        )}
                                                    </td>
                                                ))}
                                                <td className={`${DS.tableCell} text-ink-muted`}>
                                                    {(row.female + row.male).toLocaleString()}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                    <tfoot>
                                        <tr className="border-t border-line bg-tint/50">
                                            <td className={`${DS.tableCell} font-bold`}>Total</td>
                                            <td className={`${DS.tableCell} font-bold`}>
                                                {totalFemale.toLocaleString()}
                                            </td>
                                            <td className={`${DS.tableCell} font-bold`}>
                                                {totalMale.toLocaleString()}
                                            </td>
                                            <td className={`${DS.tableCell} font-bold text-brand`}>
                                                {(totalFemale + totalMale).toLocaleString()}
                                            </td>
                                        </tr>
                                    </tfoot>
                                </table>
                            </div>
                        </div>
                    </section>
                )}

                {/* Footer */}
                <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-between
                    gap-4 pt-5 border-t border-line">
                    <div className="text-sm text-ink-muted">
                        {isEdit && (
                            <span>
                                Last updated by{" "}
                                <span className="font-semibold text-ink">
                                    {dataset?.updated_by || "—"}
                                </span>
                            </span>
                        )}
                    </div>
                    <div className="flex flex-col-reverse sm:flex-row gap-3">
                        {isEdit && datasetStatus === "active" && (
                            <button
                                onClick={() => setShowArchiveModal(true)}
                                disabled={isSubmitting}
                                className={`${DS.btnOutline} justify-center`}
                            >
                                Deactivate
                            </button>
                        )}
                        <button
                            onClick={handleSubmit}
                            disabled={isSubmitting || years.length === 0}
                            className={`${DS.btnPrimary} justify-center`}
                        >
                            {isSubmitting ? "Saving..." : isEdit ? "Save" : "Add Data"}
                        </button>
                    </div>
                </div>
            </div>

            {/* Archive confirm modal */}
            <ConfirmModal
                isOpen={showArchiveModal}
                onClose={() => setShowArchiveModal(false)}
                onConfirm={handleArchive}
                isLoading={isArchiving}
                title="Archive this dataset?"
                description={[
                    "This dataset will be marked as archived.",
                    "It will no longer be visible to the public.",
                ]}
                note="This action can be reversed by reactivating the dataset."
                itemLabel="Dataset"
                itemName={datasetTitle}
                confirmLabel="Archive"
                loadingLabel="Archiving..."
            />
        </>
    );
}

export default DOHDataForm;