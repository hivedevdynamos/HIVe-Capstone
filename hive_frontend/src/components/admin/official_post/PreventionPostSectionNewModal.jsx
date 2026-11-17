import { useState } from "react";
import { Layers, Plus } from "lucide-react";

import preventionPostService from "../../../services/admin/preventionPostService.js";
import getErrorMessage from "../../../services/admin/getErrorMessage.js";
import ModalShell from "../shared/ModalShell.jsx";
import {
    FIELD_INPUT, BTN_SAVE, BTN_CANCEL, FormField, ErrorBox,
} from "./PostFormParts.jsx";

function PreventionPostSectionNewModal({
    isOpen,
    onClose,
    onCreated,
}) {
    const [sectionName, setSectionName] = useState("");
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState("");

    const handleClose = () => {
        if (saving) return;

        setSectionName("");
        setError("");
        onClose();
    };

    const handleSave = async (event) => {
        event.preventDefault();
        setError("");

        const trimmedName = sectionName.trim();

        if (!trimmedName) {
            setError("Please enter a prevention section name.");
            return;
        }

        setSaving(true);

        try {
            const response =
                await preventionPostService.createSection(trimmedName);

            // The API normally returns:
            // { success: true, message: "...", data: { ...section } }
            const possibleSections = [
                response?.data?.data,
                response?.data,
                response?.section,
                response,
            ];

            const createdSection = possibleSections.find(
                (item) =>
                    item &&
                    item.prevsection_id !== undefined &&
                    item.prevsection_id !== null
            );

            if (!createdSection) {
                throw new Error(
                    "The section was created, but its details could not be retrieved. Please refresh the sections list."
                );
            }

            onCreated?.(createdSection);

            setSectionName("");
            setError("");
            onClose();
        } catch (err) {
            console.error("Error creating prevention section:", err);

            setError(
                getErrorMessage(err, "Failed to create prevention section.")
            );
        } finally {
            setSaving(false);
        }
    };

    if (!isOpen) return null;

    return (
        <ModalShell
            icon={Layers}
            title="Add Prevention Section"
            subtitle="Create a new category for prevention posts."
            size="md"
            z="z-[90]"
            dismissible
            busy={saving}
            onClose={handleClose}
            onSubmit={handleSave}
            footer={
                <div className="grid grid-cols-2 gap-2 sm:flex sm:justify-end">
                    <button type="button" onClick={handleClose} disabled={saving} className={BTN_CANCEL}>
                        Cancel
                    </button>
                    <button
                        type="submit"
                        disabled={saving || !sectionName.trim()}
                        className={BTN_SAVE}
                    >
                        <Plus className="h-4 w-4" />
                        {saving ? "Creating..." : "Create Section"}
                    </button>
                </div>
            }
        >
            <FormField
                label="Section Name"
                right={<span className="text-[10px] text-ink-faint">{sectionName.length}/150</span>}
            >
                <input
                    type="text"
                    value={sectionName}
                    onChange={(e) => setSectionName(e.target.value)}
                    placeholder="Enter prevention section name..."
                    maxLength={150}
                    autoFocus
                    disabled={saving}
                    className={FIELD_INPUT}
                />
            </FormField>

            <ErrorBox message={error} />
        </ModalShell>
    );
}

export default PreventionPostSectionNewModal;