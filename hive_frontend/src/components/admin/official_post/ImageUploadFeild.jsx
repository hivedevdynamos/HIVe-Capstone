import { useRef, useState } from "react";
import { ImagePlus, Trash2, RefreshCw } from "lucide-react";

const MAX_FILE_MB = 10;          // largest file the admin may pick
const MAX_DIMENSION = 1280;      // longest side after resizing (px)
const MAX_OUTPUT_CHARS = 1_500_000; // keeps the JSON body well under Django's 2.5MB default

/**
 * Reads an image file, shrinks it, and returns a JPEG data URL.
 * Small output = fast saving + no backend/storage changes needed.
 */
const compressImage = (file) =>
    new Promise((resolve, reject) => {
        const reader = new FileReader();

        reader.onerror = () => reject(new Error("Could not read the selected file."));

        reader.onload = () => {
            const img = new Image();

            img.onerror = () => reject(new Error("That file is not a valid image."));

            img.onload = () => {
                const scale = Math.min(1, MAX_DIMENSION / Math.max(img.width, img.height));
                const canvas = document.createElement("canvas");
                canvas.width = Math.round(img.width * scale);
                canvas.height = Math.round(img.height * scale);

                const ctx = canvas.getContext("2d");
                ctx.fillStyle = "#ffffff"; // avoids black background on transparent PNGs
                ctx.fillRect(0, 0, canvas.width, canvas.height);
                ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

                for (const quality of [0.82, 0.7, 0.55, 0.4]) {
                    const result = canvas.toDataURL("image/jpeg", quality);
                    if (result.length <= MAX_OUTPUT_CHARS) {
                        resolve(result);
                        return;
                    }
                }

                reject(new Error("This image is too large. Please choose a smaller one."));
            };

            img.src = reader.result;
        };

        reader.readAsDataURL(file);
    });

function ImageUploadField({
    value,
    onChange,
    disabled = false,
    label = "Post Image",
}) {
    const inputRef = useRef(null);
    const [processing, setProcessing] = useState(false);
    const [error, setError] = useState("");

    const openPicker = () => {
        if (!disabled && !processing) inputRef.current?.click();
    };

    const handleFile = async (event) => {
        const file = event.target.files?.[0];
        event.target.value = ""; // allow re-picking the same file
        if (!file) return;

        setError("");

        if (!file.type.startsWith("image/")) {
            setError("Please choose an image file (JPG, PNG, WEBP...).");
            return;
        }

        if (file.size > MAX_FILE_MB * 1024 * 1024) {
            setError(`Image must be ${MAX_FILE_MB}MB or smaller.`);
            return;
        }

        setProcessing(true);
        try {
            onChange(await compressImage(file));
        } catch (err) {
            setError(err.message || "Failed to process the image.");
        } finally {
            setProcessing(false);
        }
    };

    return (
        <div className="space-y-2">
            <div className="flex items-center gap-2">
                <label className="block text-[11px] font-bold uppercase tracking-widest text-brand">
                    {label}
                </label>
                <span className="text-[10px] font-semibold text-brand bg-tint border border-line px-2 py-0.5 rounded-full">
                    OPTIONAL
                </span>
            </div>

            <input
                ref={inputRef}
                type="file"
                accept="image/*"
                onChange={handleFile}
                className="hidden"
            />

            {value ? (
                <div className="flex flex-col sm:flex-row sm:items-center gap-4 rounded-xl border border-line bg-surface/60 p-3">
                    <img
                        src={value}
                        alt="Post preview"
                        className="h-40 w-full sm:h-24 sm:w-24 shrink-0 rounded-lg border border-line bg-white object-cover"
                    />

                    <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
                        <button
                            type="button"
                            onClick={openPicker}
                            disabled={disabled || processing}
                            className="h-9 px-4 rounded-full bg-[#FF6B6B] hover:bg-[#ff5252] text-white text-xs
                                font-bold transition inline-flex items-center justify-center gap-2 disabled:opacity-50"
                        >
                            <RefreshCw className="w-3.5 h-3.5" />
                            {processing ? "Processing..." : "Change Image"}
                        </button>

                        <button
                            type="button"
                            onClick={() => {
                                setError("");
                                onChange(null);
                            }}
                            disabled={disabled || processing}
                            className="h-9 px-4 rounded-full border border-red-500 bg-white text-red-600 text-xs
                                font-bold transition inline-flex items-center justify-center gap-2
                                hover:bg-red-600 hover:text-white disabled:opacity-50"
                        >
                            <Trash2 className="w-3.5 h-3.5" />
                            Remove
                        </button>
                    </div>
                </div>
            ) : (
                <button
                    type="button"
                    onClick={openPicker}
                    disabled={disabled || processing}
                    className="w-full flex flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed
                        border-[#d9baba] hover:border-brand bg-surface/60 px-4 py-6 text-ink-muted
                        hover:text-brand transition disabled:opacity-50"
                >
                    <ImagePlus className="w-6 h-6" />
                    <span className="text-sm font-semibold">
                        {processing ? "Processing image..." : "Add Image"}
                    </span>
                    <span className="text-xs text-ink-faint text-center">
                        JPG, PNG or WEBP — you can skip this if the post doesn't need one.
                    </span>
                </button>
            )}

            {error && <p className="text-xs text-red-600">{error}</p>}
        </div>
    );
}

export default ImageUploadField;