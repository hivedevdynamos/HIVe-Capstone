import { ChevronRight } from "lucide-react";
import { DS, TEXT } from "../../../styles/adminDesignSystem.js";

/**
 * Breadcrumb navigation for sub-views.
 *
 * Props:
 *  crumbs — array of { label, onClick? }
 *           last item is current (not clickable)
 *
 * Example:
 *  crumbs={[
 *    { label: 'Accounts', onClick: () => goToList() },
 *    { label: 'Community', onClick: () => goToCommunity() },
 *    { label: 'Juan Dela Cruz' },
 *  ]}
 */
function Breadcrumb({ crumbs = [] }) {
    return (
        <nav aria-label="Breadcrumb" className={DS.breadcrumbWrapper}>
            {crumbs.map((crumb, index) => {
                const isLast = index === crumbs.length - 1;
                return (
                    <span key={index} className="flex items-center gap-2">
                        {index > 0 && (
                            <span className={TEXT.breadcrumbSep} aria-hidden="true">
                                <ChevronRight className="w-4 h-4" />
                            </span>
                        )}
                        {isLast || !crumb.onClick ? (
                            <span
                                className={TEXT.breadcrumbCurrent}
                                aria-current={isLast ? "page" : undefined}
                            >
                                {crumb.label}
                            </span>
                        ) : (
                            <button
                                onClick={crumb.onClick}
                                className={`${TEXT.breadcrumbLink} hover:underline underline-offset-4`}
                            >
                                {crumb.label}
                            </button>
                        )}
                    </span>
                );
            })}
        </nav>
    );
}

export default Breadcrumb;