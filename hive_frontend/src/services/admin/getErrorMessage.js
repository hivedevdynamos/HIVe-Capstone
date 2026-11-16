/**
 * Turns an axios error into a readable string.
 * Handles { error: "..." }, { message: "..." } and DRF { errors: { field: [...] } }.
 */
export default function getErrorMessage(
    error,
    fallback = "Something went wrong. Please try again."
) {
    const data = error?.response?.data;

    if (data) {
        if (typeof data.error === "string") return data.error;
        if (typeof data.message === "string") return data.message;
        if (typeof data.detail === "string") return data.detail;
        
        const details = data.errors || data.error;
        if (details && typeof details === "object") {
            return Object.entries(details)
                .map(([field, msg]) =>
                    `${field}: ${Array.isArray(msg) ? msg.join(" ") : msg}`
                )
                .join(" | ");
        }
    }

    return error?.message || fallback;
}