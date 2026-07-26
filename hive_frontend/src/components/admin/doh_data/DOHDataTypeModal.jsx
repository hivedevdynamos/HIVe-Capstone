import { DS } from "../../../styles/adminDesignSystem.js";

const DOH_DATA_TYPES = [
    {
        value: "province",
        label: "Distribution of HIV/AIDS cases by Province",
    },
    {
        value: "age_group",
        label: "Age Group and Sex Distribution of HIV/AIDS cases",
    },
];

function DOHDataTypeModal({ isOpen, onClose, onSelect }) {
    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/50 z-[60] flex items-center justify-center p-4">
            <div className="bg-white rounded-xl shadow-2xl max-w-md w-full border border-[#ead8d8]">

                {/* Header */}
                <div className="px-6 py-5 border-b border-[#ead8d8]">
                    <h3 className="text-lg font-bold text-center text-[#8A1B1B]">
                        Choose DOH Data Type
                    </h3>
                </div>

                {/* Options */}
                <div className="p-6 space-y-3">
                    {DOH_DATA_TYPES.map((type) => (
                        <button
                            key={type.value}
                            onClick={() => onSelect(type.value)}
                            className="w-full bg-[#8A1B1B] hover:bg-[#6d1515] text-white px-5 py-3 rounded-lg text-sm font-semibold transition text-center"
                        >
                            {type.label}
                        </button>
                    ))}
                </div>

                {/* Cancel */}
                <div className="px-6 pb-6">
                    <button
                        onClick={onClose}
                        className="w-full border border-[#ead8d8] text-[#666] hover:bg-[#f3d3d3] hover:text-[#8A1B1B] hover:border-[#8A1B1B] px-5 py-3 rounded-lg text-sm font-semibold transition"
                    >
                        Cancel
                    </button>
                </div>
            </div>
        </div>
    );
}

export default DOHDataTypeModal;