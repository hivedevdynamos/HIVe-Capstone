import { useState, useEffect } from "react";
import { Upload, X } from "lucide-react";
import { DS, formatDate } from "../../../styles/adminDesignSystem.js";
import dohDataService from "../../../services/admin/dohDataService.js";
import ConfirmModal from "../shared/ConfirmModal.jsx";

// ── Constants ─────────────────────────────────────────────────────────────────

const DEFAULT_PROVINCES = ["Bohol Province", "Cebu Province", "Unknown"];

const DEFAULT_AGE_GROUPS = [
    "<15", "15-24", "25-34", "35-49", "50 & older", "Unknown"
];

const SOURCE_OPTIONS = [
    { value: "DOH-REASU", label: "DOH - REASU" },
];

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

function initProvinceCells(years, provinces) {
    const cells = {};
    years.forEach((year) => {
        provinces.forEach((_, colIdx) => {
            cells[`${year}-${colIdx}`] = 0;
        });
    });
    return cells;
}

function initAgeGroupRows(ageGroups) {
    return ageGroups.map((ag) => ({
        age_group: ag,
        female:    0,
        male:      0,
    }));
}

// ── Component ─────────────────────────────────────────────────────────────────

function DOHDataForm({ type, dataset, onBack, onSuccess }) {
    const isEdit = Boolean(dataset);

    // ── Shared fields ─────────────────────────────────────────────────────────
    const [title,      setTitle]      = useState("");
    const [startDate,  setStartDate]  = useState("");
    const [endDate,    setEndDate]    = useState("");
    const [source,     setSource]     = useState("DOH-REASU");
    const [proofFile,  setProofFile]  = useState(null);
    const [proofName,  setProofName]  = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error,      setError]      = useState(null);
    const [showArchiveModal, setShowArchiveModal] = useState(false);
    const [isArchiving,      setIsArchiving]      = useState(false);

    // ── Province table state ──────────────────────────────────────────────────
    const [provinces,    setProvinces]    = useState(DEFAULT_PROVINCES);
    const [cells,        setCells]        = useState({});
    const [editingCell,  setEditingCell]  = useState(null); // { key: "year-colIdx" }
    const [editingHeader, setEditingHeader] = useState(null); // colIdx

    // ── Age group table state ─────────────────────────────────────────────────
    const [ageRows, setAgeRows] = useState(initAgeGroupRows(DEFAULT_AGE_GROUPS));

    // ── Derived years ─────────────────────────────────────────────────────────
    const years = getYearsFromRange(startDate, endDate);

    // ── Populate form when editing ────────────────────────────────────────────
    useEffect(() => {
        if (!isEdit || !dataset) return;

        if (type === "province") {
            setTitle(dataset.case_prov_title      || "");
            setStartDate(dataset.case_prov_start_date || "");
            setEndDate(dataset.case_prov_end_date   || "");
            setSource(dataset.case_prov_source     || "DOH-REASU");
            setProofName(dataset.proof             || "");

            // Rebuild province columns and cells from existing rows
            const existingRows = dataset.rows || [];
            const locationSet  = [...new Set(existingRows.map((r) => r.location))];
            const cols         = locationSet.length > 0 ? locationSet : DEFAULT_PROVINCES;
            setProvinces(cols);

            const rebuilt = {};
            const derivedYears = getYearsFromRange(
                dataset.case_prov_start_date,
                dataset.case_prov_end_date
            );
            derivedYears.forEach((year) => {
                cols.forEach((loc, colIdx) => {
                    const match = existingRows.find(
                        (r) => r.year === year && r.location === loc
                    );
                    rebuilt[`${year}-${colIdx}`] = match ? match.cases : 0;
                });
            });
            setCells(rebuilt);

        } else {
            setTitle(dataset.case_ag_title      || "");
            setStartDate(dataset.case_ag_start_date || "");
            setEndDate(dataset.case_ag_end_date   || "");
            setSource(dataset.case_ag_source     || "DOH-REASU");
            setProofName(dataset.proof           || "");

            // Rebuild age group rows from existing rows
            const existingRows = dataset.rows || [];
            const rebuilt = DEFAULT_AGE_GROUPS.map((ag) => {
                const match = existingRows.find((r) => r.age_group === ag);
                return {
                    age_group: ag,
                    female:    match ? match.female : 0,
                    male:      match ? match.male   : 0,
                };
            });
            setAgeRows(rebuilt);
        }
    }, [isEdit, dataset, type]);

    // ── Re-init province cells when dates change ──────────────────────────────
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

        if (type === "province") {
            formData.append("title",      title);
            formData.append("start_date", startDate);
            formData.append("end_date",   endDate);
            formData.append("source",     source);
            formData.append("rows",       JSON.stringify(buildProvinceRows()));
            if (proofFile) formData.append("proof_file", proofFile);

            setIsSubmitting(true);
            try {
                if (isEdit) {
                    await dohDataService.updateProvinceData(dataset.id, formData);
                } else {
                    await dohDataService.addProvinceData(formData);
                }
                onSuccess();
            } catch (err) {
                setError(err.response?.data?.error || "Failed to save data. Please try again.");
            } finally {
                setIsSubmitting(false);
            }

        } else {
            formData.append("title",      title);
            formData.append("start_date", startDate);
            formData.append("end_date",   endDate);
            formData.append("source",     source);
            formData.append("rows",       JSON.stringify(buildAgeGroupRows()));
            if (proofFile) formData.append("proof_file", proofFile);

            setIsSubmitting(true);
            try {
                if (isEdit) {
                    await dohDataService.updateAgeGroupData(dataset.id, formData);
                } else {
                    await dohDataService.addAgeGroupData(formData);
                }
                onSuccess();
            } catch (err) {
                setError(err.response?.data?.error || "Failed to save data. Please try again.");
            } finally {
                setIsSubmitting(false);
            }
        }
    };

    // ── Archive ───────────────────────────────────────────────────────────────
    const handleArchive = async () => {
        setIsArchiving(true);
        try {
            if (type === "province") {
                await dohDataService.archiveProvinceData(dataset.id);
            } else {
                await dohDataService.archiveAgeGroupData(dataset.id);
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

    return (
        <>
            <div className={DS.cardPadded}>

                {/* Header row */}
                <div className="flex items-center justify-between mb-6">
                    <h2 className="text-lg font-bold text-[#8A1B1B]">
                        {isEdit ? "Update Data" : "Add Data"}
                    </h2>
                    <div className="flex items-center gap-3">
                        {isEdit && dataset?.status === "active" && (
                            <span className="bg-[#317C40] text-white px-3 py-1 rounded-full text-xs font-semibold">
                                Active
                            </span>
                        )}
                        <button onClick={onBack} className={DS.btnOutline}>
                            ← Back
                        </button>
                    </div>
                </div>

                {/* Error */}
                {error && (
                    <div className="mb-4 bg-red-50 border border-red-200 text-red-600 text-sm px-4 py-3 rounded-lg">
                        {error}
                    </div>
                )}

                {/* Fields */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">

                    {/* Title */}
                    <div className="space-y-1">
                        <label className="text-sm font-semibold text-[#8A1B1B]">
                            Enter title:
                        </label>
                        <input
                            type="text"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            placeholder={
                                type === "province"
                                    ? "Distribution of HIV/AIDS cases by Province"
                                    : "Age Group and Sex Distribution of HIV/AIDS cases"
                            }
                            className={DS.searchInput}
                        />
                    </div>

                    {/* Source */}
                    <div className="space-y-1">
                        <label className="text-sm font-semibold text-[#8A1B1B]">
                            Source:
                        </label>
                        <select
                            value={source}
                            onChange={(e) => setSource(e.target.value)}
                            className={`${DS.selectInput} w-full`}
                        >
                            {SOURCE_OPTIONS.map((opt) => (
                                <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                </option>
                            ))}
                        </select>
                    </div>

                    {/* Timeline */}
                    <div className="space-y-1">
                        <label className="text-sm font-semibold text-[#8A1B1B]">
                            Enter timeline:
                        </label>
                        <div className="flex gap-3 items-center">
                            <div className="flex items-center gap-2">
                                <span className="text-sm text-[#666]">Start:</span>
                                <input
                                    type="date"
                                    value={startDate}
                                    onChange={(e) => setStartDate(e.target.value)}
                                    className={DS.selectInput}
                                />
                            </div>
                            <div className="flex items-center gap-2">
                                <span className="text-sm text-[#666]">End:</span>
                                <input
                                    type="date"
                                    value={endDate}
                                    onChange={(e) => setEndDate(e.target.value)}
                                    className={DS.selectInput}
                                />
                            </div>
                        </div>
                    </div>

                    {/* Proof upload */}
                    <div className="space-y-1">
                        <label className="text-sm font-semibold text-[#8A1B1B]">
                            Source Document: <span className="text-[#999] font-normal">(optional)</span>
                        </label>
                        {proofName && !proofFile && (
                            <p className="text-xs text-[#666] mb-1">
                                Current: {proofName.split("/").pop()}
                            </p>
                        )}
                        <div className="flex items-center gap-2">
                            <label className={`${DS.btnOutline} cursor-pointer`}>
                                <Upload className="w-4 h-4" />
                                {proofFile ? proofFile.name : "Upload File"}
                                <input
                                    type="file"
                                    accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.webp"
                                    className="hidden"
                                    onChange={(e) => setProofFile(e.target.files[0] || null)}
                                />
                            </label>
                            {proofFile && (
                                <button
                                    onClick={() => setProofFile(null)}
                                    className="text-[#999] hover:text-[#8A1B1B] transition"
                                >
                                    <X className="w-4 h-4" />
                                </button>
                            )}
                        </div>
                    </div>
                </div>

                {/* ── Province Table ─────────────────────────────────────────── */}
                {type === "province" && (
                    <div className="mb-6">
                        {years.length === 0 ? (
                            <p className="text-sm text-[#999] text-center py-6 border border-dashed border-[#ead8d8] rounded-lg">
                                Enter a valid start and end date to generate the table.
                            </p>
                        ) : (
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
                                                            className="w-full bg-white text-[#333] px-2 py-1 rounded text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-[#8A1B1B]"
                                                            onBlur={(e) => commitHeader(colIdx, e.target.value)}
                                                            onKeyDown={(e) => {
                                                                if (e.key === "Enter") commitHeader(colIdx, e.target.value);
                                                                if (e.key === "Escape") setEditingHeader(null);
                                                            }}
                                                        />
                                                    ) : (
                                                        <span
                                                            className="cursor-pointer hover:underline"
                                                            title="Click to edit"
                                                            onClick={() => setEditingHeader(colIdx)}
                                                        >
                                                            {prov}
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
                                                                    min="0"
                                                                    defaultValue={getCellValue(year, colIdx)}
                                                                    className="w-24 bg-white border border-[#8A1B1B] px-2 py-1 rounded text-sm focus:outline-none focus:ring-2 focus:ring-[#8A1B1B]"
                                                                    onBlur={(e) => commitCell(year, colIdx, e.target.value)}
                                                                    onKeyDown={(e) => {
                                                                        if (e.key === "Enter") commitCell(year, colIdx, e.target.value);
                                                                        if (e.key === "Escape") setEditingCell(null);
                                                                    }}
                                                                />
                                                            ) : (
                                                                <span className="cursor-pointer hover:text-[#8A1B1B] transition">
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
                        )}
                    </div>
                )}

                {/* ── Age Group Table ────────────────────────────────────────── */}
                {type === "age_group" && (
                    <div className="mb-6">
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
                                                            min="0"
                                                            defaultValue={row[field]}
                                                            className="w-24 bg-white border border-[#8A1B1B] px-2 py-1 rounded text-sm focus:outline-none focus:ring-2 focus:ring-[#8A1B1B]"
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
                                                        <span className="cursor-pointer hover:text-[#8A1B1B] transition">
                                                            {row[field].toLocaleString()}
                                                        </span>
                                                    )}
                                                </td>
                                            ))}
                                            {/* Total — auto computed */}
                                            <td className={`${DS.tableCell} text-[#666]`}>
                                                {(row.female + row.male).toLocaleString()}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {/* Footer */}
                <div className="flex items-center justify-between pt-4 border-t border-[#ead8d8]">
                    <div className="text-sm text-[#666]">
                        {isEdit && (
                            <span>
                                Last updated by{" "}
                                <span className="font-semibold text-[#333]">
                                    {dataset?.updated_by || "—"}
                                </span>
                            </span>
                        )}
                    </div>
                    <div className="flex gap-3">
                        {isEdit && dataset?.status === "active" && (
                            <button
                                onClick={() => setShowArchiveModal(true)}
                                disabled={isSubmitting}
                                className={DS.btnPrimary}
                            >
                                Deactivate
                            </button>
                        )}
                        <button
                            onClick={handleSubmit}
                            disabled={isSubmitting || years.length === 0}
                            className={DS.btnClinic}
                        >
                            {isSubmitting
                                ? "Saving..."
                                : isEdit ? "Save" : "Add Data"
                            }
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
                note="This action can be reversed by contacting a superuser."
                itemLabel="Dataset"
                itemName={datasetTitle}
                confirmLabel="Archive"
                loadingLabel="Archiving..."
            />
        </>
    );
}

export default DOHDataForm;