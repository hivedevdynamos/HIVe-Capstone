import { useState, useEffect } from "react";
import { Layers, Plus } from "lucide-react";

import officialPostService from "../../../services/admin/officialPostService.js";
import getErrorMessage from "../../../services/admin/getErrorMessage.js";
import ModalShell from "../shared/ModalShell.jsx";
import {
    FIELD_INPUT, BTN_SAVE, BTN_CANCEL, FormField, ErrorBox,
} from "./PostFormParts.jsx";

function OfficialPostSectionNewModal({
    isOpen,
    onClose,
    onCreated,
}) {
    const [sectionName, setSectionName] = useState("");
    const [isSaving, setIsSaving] = useState(false);
    const [error, setError] = useState("");

    useEffect(() => {
        if (isOpen) {
            setSectionName("");
            setError("");
            setIsSaving(false);
        }
    }, [isOpen]);

    const handleSave = async () => {
        setError("");

        const trimmedName = sectionName.trim();

        if (!trimmedName) {
            setError("Please enter an official section name.");
            return;
        }

        if (trimmedName.length > 150) {
            setError("Section name cannot exceed 150 characters.");
            return;
        }

        setIsSaving(true);

        try {
            const response =
                await officialPostService.createSection(trimmedName);

            const newSection = response?.data;

            if (!newSection?.offsection_id) {
                throw new Error(
                    "The section was created, but its details could not be retrieved."
                );
            }

            onCreated(newSection);
            onClose();
        } catch (err) {
            console.error("Failed to create official section:", err);

            setError(
                getErrorMessage(
                    err,
                    "Failed to create official section. Please try again."
                )
            );
        } finally {
            setIsSaving(false);
        }
    };

    if (!isOpen) return null;

    return (
        <ModalShell
            icon={Layers}
            title="Add Official Section"
            subtitle="Create a new section for Official Posts."
            size="md"
            z="z-[80]"
            dismissible
            busy={isSaving}
            onClose={onClose}
            footer={
                <div className="grid grid-cols-2 gap-2 sm:flex sm:justify-end">
                    <button type="button" onClick={onClose} disabled={isSaving} className={BTN_CANCEL}>
                        Cancel
                    </button>
                    <button
                        type="button"
                        onClick={handleSave}
                        disabled={isSaving || !sectionName.trim()}
                        className={BTN_SAVE}
                    >
                        <Plus className="h-4 w-4" />
                        {isSaving ? "Creating..." : "Create Section"}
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
                    onKeyDown={(e) => {
                        if (e.key === "Enter" && !isSaving) {
                            handleSave();
                        }
                    }}
                    placeholder="Enter section name..."
                    maxLength={150}
                    disabled={isSaving}
                    autoFocus
                    className={FIELD_INPUT}
                />
            </FormField>

            <ErrorBox message={error} />
        </ModalShell>
    );
}

export default OfficialPostSectionNewModal;