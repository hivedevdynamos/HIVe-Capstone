/**
 * Hero banner for the top of a page or section: red gradient with a faint
 * hexagon pattern, a small label pill, a large title, a subtitle, and an
 * optional oversized watermark number.
 *
 * Props:
 *  eyebrow   - text for the small pill (e.g. "Section 1")
 *  title     - main heading
 *  subtitle  - supporting line
 *  watermark - big faint text at the bottom right (e.g. "01")
 *  children  - optional row of actions / stats shown under the text
 */

const HEX_SVG =
    "<svg xmlns='http://www.w3.org/2000/svg' width='56' height='100' viewBox='0 0 56 100'>" +
    "<path d='M28 66L0 50L0 16L28 0L56 16L56 50L28 66L28 100' fill='none' stroke='white' stroke-opacity='0.1' stroke-width='2'/>" +
    "<path d='M28 0L28 34L0 50L0 84L28 100L56 84L56 50L28 34' fill='none' stroke='white' stroke-opacity='0.1' stroke-width='2'/>" +
    "</svg>";

const HEX_PATTERN = `url("data:image/svg+xml,${encodeURIComponent(HEX_SVG)}")`;

function PageBanner({ eyebrow, title, subtitle, watermark, children }) {
    return (
        <section
            className="relative overflow-hidden rounded-2xl bg-linear-to-br from-[#A82222] via-brand
                to-[#5c1010] text-white shadow-sm px-5 py-6 sm:px-8 sm:py-7"
        >
            {/* Hexagon pattern */}
            <div
                aria-hidden="true"
                className="absolute inset-0"
                style={{ backgroundImage: HEX_PATTERN, backgroundSize: "56px 100px" }}
            />

            {/* Watermark number */}
            {watermark && (
                <span
                    aria-hidden="true"
                    className="pointer-events-none select-none absolute -bottom-8 -right-1 sm:-right-3
                        text-[8rem] sm:text-[11rem] leading-none font-extrabold text-white/10"
                >
                    {watermark}
                </span>
            )}

            <div className="relative">
                {eyebrow && (
                    <span className="inline-flex items-center rounded-full bg-white/20 px-3 py-1 text-xs font-bold tracking-wide">
                        {eyebrow}
                    </span>
                )}

                <h2 className="mt-3 text-2xl sm:text-3xl font-bold leading-tight">{title}</h2>

                {subtitle && (
                    <p className="mt-2 max-w-2xl text-sm sm:text-base leading-relaxed text-white/80">
                        {subtitle}
                    </p>
                )}

                {children && <div className="mt-5">{children}</div>}
            </div>
        </section>
    );
}

export default PageBanner;