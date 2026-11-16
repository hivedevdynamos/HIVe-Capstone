import { useCallback, useContext, useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { LogOut, Menu, Settings } from "lucide-react";
import UserContext from "../../UserContext.jsx";
import userIcon from "../../assets/user.png";
import NotificationBell from "./notifications/NotificationBell.jsx";
import { getPageMeta, ADMIN_SETTINGS } from "./adminNav.js";
import useDismiss from "./useDismiss.js";
import useAdminLogout from "./useAdminLogout.js";

const FOCUS =
	"focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40";

function AdminNavbar({ onOpenSidebar, isSidebarOpen = false }) {
	const { user } = useContext(UserContext);
	const { pathname } = useLocation();
	const { title, subtitle } = getPageMeta(pathname);

	const [menuOpen, setMenuOpen] = useState(false);
	const menuRef = useRef(null);
	const closeMenu = useCallback(() => setMenuOpen(false), []);
	useDismiss(menuOpen, closeMenu, menuRef);
	useEffect(() => closeMenu(), [pathname, closeMenu]);

	const { logout, pending } = useAdminLogout();

	const roleLabel =
		Array.isArray(user?.roles) && user.roles.length
			? String(user.roles[0])
			: user?.is_superuser
				? "Superuser"
				: "";

	return (
		// `sticky top-0` keeps the bar pinned whichever element ends up scrolling,
		// and it is also the anchor for the notification panel on phones.
		<header className="sticky top-0 z-30 w-full border-b border-line bg-surface px-4 py-3 text-brand md:px-6 md:py-4">
			<div className="mx-auto flex max-w-full items-center justify-between gap-3">
				<div className="flex min-w-0 items-center gap-3">
					<button
						type="button"
						onClick={onOpenSidebar}
						aria-label="Open sidebar"
						aria-controls="admin-sidebar"
						aria-expanded={isSidebarOpen}
						className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-brand transition hover:bg-tint active:scale-95 lg:hidden ${FOCUS}`}
					>
						<Menu className="h-[17px] w-[17px]" strokeWidth={2.25} aria-hidden="true" />
					</button>

					<div className="min-w-0">
						<h1 className="truncate text-lg font-extrabold md:text-3xl">{title}</h1>
						<p className="mt-1 hidden truncate text-sm text-brand/80 sm:block">{subtitle}</p>
					</div>
				</div>

				<div className="flex items-center gap-3 md:gap-4">
					<NotificationBell />

					<div className="relative" ref={menuRef}>
						<button
							type="button"
							onClick={() => setMenuOpen((o) => !o)}
							aria-label="Account menu"
							aria-haspopup="menu"
							aria-expanded={menuOpen}
							className={`group flex items-center gap-2 rounded-full ${FOCUS}`}
						>
							<span
								title={user?.email}
								className="hidden max-w-[140px] truncate text-sm sm:inline md:max-w-[200px] lg:max-w-[300px]"
							>
								{user?.email}
							</span>
							<span className="flex h-8 w-8 sm:h-10 sm:w-10 items-center justify-center overflow-hidden rounded-full bg-brand shadow-sm ring-2 ring-brand/20 transition group-hover:ring-brand/40">
								<img
									src={user?.profile_img || userIcon}
									alt=""
									className="h-full w-full object-cover"
								/>
							</span>
						</button>

						{menuOpen && (
							<div
								role="menu"
								className="absolute right-0 top-full z-50 mt-2 w-64 overflow-hidden rounded-xl border border-line bg-white shadow-xl"
							>
								<div className="border-b border-line px-4 py-3">
									<p className="truncate text-sm font-semibold text-ink">{user?.email}</p>
									{roleLabel && (
										<p className="mt-0.5 text-xs capitalize text-ink-muted">{roleLabel}</p>
									)}
								</div>

								<Link
									to={ADMIN_SETTINGS.to}
									role="menuitem"
									className={`flex items-center gap-3 px-4 py-3 text-sm text-ink transition hover:bg-surface ${FOCUS}`}
								>
									<Settings className="h-4 w-4 text-brand" aria-hidden="true" />
									Settings
								</Link>
								<button
									type="button"
									role="menuitem"
									onClick={logout}
									disabled={pending}
									className={`flex w-full items-center gap-3 border-t border-line px-4 py-3 text-left text-sm text-ink transition hover:bg-surface disabled:opacity-60 ${FOCUS}`}
								>
									<LogOut className="h-4 w-4 text-brand" aria-hidden="true" />
									{pending ? "Logging out…" : "Logout"}
								</button>
							</div>
						)}
					</div>
				</div>
			</div>
		</header>
	);
}

export default AdminNavbar;