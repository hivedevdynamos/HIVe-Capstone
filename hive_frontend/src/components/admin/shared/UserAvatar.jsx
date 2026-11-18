import { useState } from "react";

const SIZES = {
    sm: "w-8 h-8 text-xs",
    md: "w-10 h-10 text-sm",
    lg: "w-20 h-20 text-2xl",
};

const TONES = {
    brand:  "bg-tint text-brand",
    clinic: "bg-[#e8f3eb] text-[#2d5016]",
};

function getInitials(name) {
    const parts = (name || "").trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return "?";
    const first = parts[0][0];
    const last = parts.length > 1 ? parts[parts.length - 1][0] : "";
    return (first + last).toUpperCase();
}

/**
 * Round avatar: shows the profile picture when there is one, otherwise
 * (or if the image fails to load) the person's initials.
 *
 * Props:
 *  name - used for the initials and the alt text
 *  src  - profile picture URL (optional)
 *  size - "sm" | "md" | "lg" (default "md")
 *  tone - "brand" | "clinic" (default "brand")
 */
function UserAvatar({ name, src, size = "md", tone = "brand" }) {
    const [failed, setFailed] = useState(false);
    const showImage = src && !failed;

    return (
        <span
            className={`${SIZES[size] || SIZES.md} shrink-0 rounded-full ${TONES[tone] || TONES.brand}
                font-semibold flex items-center justify-center overflow-hidden select-none`}
            aria-hidden={!showImage}
        >
            {showImage ? (
                <img
                    src={src}
                    alt={name ? `${name} profile` : "Profile"}
                    className="w-full h-full object-cover"
                    onError={() => setFailed(true)}
                />
            ) : (
                getInitials(name)
            )}
        </span>
    );
}

export default UserAvatar;
