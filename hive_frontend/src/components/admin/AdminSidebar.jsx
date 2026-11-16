import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { ChevronDown, LogOut, PanelLeftClose, PanelLeftOpen, X } from "lucide-react";
import logo from "../../assets/hive_logo_circle_plain.png";
import { ADMIN_NAV, ADMIN_SETTINGS } from "./adminNav.js";
import useAdminLogout from "./useAdminLogout.js";

const FOCUS =
	"focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/40";

// Hover only changes the background (no font-weight change => no text jitter).
const rowClass = (active, compact) =>
	[
		"group relative flex w-full items-center rounded-lg py-3 text-sm transition-colors",
		compact ? "justify-center px-0" : "gap-3 px-4",
		active
			? "bg-white font-semibold shadow-sm before:absolute before:inset-y-2 before:left-0 before:w-1 before:rounded-r before:bg-brand"
			: "hover:bg-white/70",
		FOCUS,
	].join(" ");

function NavItem({ item, compact, onNavigate }) {
	const Icon = item.icon;
	return (
		<NavLink
			to={item.to}
			onClick={onNavigate}
			title={compact ? item.label : undefined}
			aria-label={compact ? item.label : undefined}
			className={({ isActive }) => rowClass(isActive, compact)}
		>
			<Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
			{!compact && <span className="truncate">{item.label}</span>}
		</NavLink>
	);
}

function AccountsGroup({ item, compact, onNavigate }) {
	const { pathname } = useLocation();
	const active = pathname.startsWith(item.base);
	const [open, setOpen] = useState(active);
	const Icon = item.icon;

	// Opening an accounts page from elsewhere (e.g. a notification) expands the group
	useEffect(() => {
		if (active) setOpen(true);
	}, [active]);

	// Collapsed: the icon is a real link, so Accounts stays reachable
	if (compact) {
		return (
			<Link
				to={item.children[0].to}
				onClick={onNavigate}
				title={item.label}
				aria-label={item.label}
				aria-current={active ? "page" : undefined}
				className={rowClass(active, true)}
			>
				<Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
			</Link>
		);
	}

	return (
		<div>
			<button
				type="button"
				onClick={() => setOpen((o) => !o)}
				aria-expanded={open}
				aria-controls="accounts-submenu"
				className={`${rowClass(false, false)} ${active ? "font-semibold" : ""}`}
			>
				<Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
				<span className="flex-1 truncate text-left">{item.label}</span>
				<ChevronDown
					aria-hidden="true"
					className={`h-4 w-4 shrink-0 transition-transform ${open ? "rotate-180" : ""}`}
				/>
			</button>

			{open && (
				<ul id="accounts-submenu" className="ml-9 mt-1 space-y-1">
					{item.children.map((child) => (
						<li key={child.to}>
							<NavLink
								to={child.to}
								onClick={onNavigate}
								className={({ isActive }) =>
									[
										"block rounded-md px-3 py-1.5 text-sm transition-colors",
										isActive ? "bg-white font-semibold shadow-sm" : "hover:bg-white/70",
										FOCUS,
									].join(" ")
								}
							>
								{child.label}
							</NavLink>
						</li>
					))}
				</ul>
			)}
		</div>
	);
}

function AdminSidebar({
	isCollapsed = false,
	isMobileOpen = false,
	onToggleCollapse,
	onCloseMobile = () => { },
}) {
	const { logout, pending } = useAdminLogout();

	// The mobile drawer always shows labels, whatever the desktop collapse state is.
	const compact = isCollapsed && !isMobileOpen;
	const ToggleIcon = isCollapsed ? PanelLeftOpen : PanelLeftClose;

	return (
		<>
			{isMobileOpen && (
				<button
					type="button"
					aria-label="Close sidebar overlay"
					tabIndex={-1}
					onClick={onCloseMobile}
					className="fixed inset-0 z-40 bg-black/40 lg:hidden"
				/>
			)}

			<aside
				id="admin-sidebar"
				className={`fixed inset-y-0 left-0 z-50 flex h-dvh shrink-0 flex-col border-r border-line bg-sidebar text-brand transition-[transform,width] duration-300 lg:sticky lg:top-0 lg:translate-x-0 ${isMobileOpen ? "translate-x-0" : "-translate-x-full"
					} ${compact ? "w-20" : "w-72 lg:w-64"}`}
			>
				{/* Brand row */}
				<div
					className={`flex items-center px-3 py-4 ${compact ? "justify-center" : "justify-between gap-3"
						}`}
				>
					<div className="flex min-w-0 items-center gap-3">
						<div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-white shadow-sm ring-1 ring-brand/10">
							<img
								src={logo}
								alt="HIVe logo"
								className="h-7 w-7 scale-150 object-contain"
							/>
						</div>
						{!compact && <p className="truncate text-xl font-semibold">HIVe Admin</p>}
					</div>

					<button
						type="button"
						onClick={onCloseMobile}
						aria-label="Close sidebar"
						className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white/80 text-brand/80 shadow-sm ring-1 ring-brand/10 transition hover:bg-white hover:text-brand active:scale-95 lg:hidden ${FOCUS}`}
					>
						<X className="h-[18px] w-[18px]" strokeWidth={2.25} aria-hidden="true" />
					</button>
				</div>

				{/* Navigation */}
				<div className="flex min-h-0 flex-1 flex-col overflow-y-auto thin-scrollbar">
				<nav aria-label="Admin navigation" className="flex-1 px-3 pb-4">
					<ul className="mt-2 space-y-2">
						{ADMIN_NAV.map((item) => (
							<li key={item.label}>
								{item.children ? (
									<AccountsGroup item={item} compact={compact} onNavigate={onCloseMobile} />
								) : (
									<NavItem item={item} compact={compact} onNavigate={onCloseMobile} />
								)}
							</li>
						))}
					</ul>
				</nav>

				{/* Footer */}
				<div className="space-y-2 border-t border-line px-3 pt-3 pb-24 lg:pb-3">
					<button
						type="button"
						onClick={onToggleCollapse}
						aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
						title={compact ? "Expand sidebar" : undefined}
						className={`hidden w-full items-center rounded-lg py-3 text-sm transition-colors hover:bg-white/70 lg:flex ${compact ? "justify-center px-0" : "gap-3 px-4"
							} ${FOCUS}`}
					>
						<ToggleIcon className="h-5 w-5 shrink-0" aria-hidden="true" />
						{!compact && <span>Collapse</span>}
					</button>

					<NavItem item={ADMIN_SETTINGS} compact={compact} onNavigate={onCloseMobile} />

					<button
						type="button"
						onClick={logout}
						disabled={pending}
						title={compact ? "Logout" : undefined}
						aria-label={compact ? "Logout" : undefined}
						className={`flex w-full items-center rounded-lg py-3 text-sm transition-colors hover:bg-white/70 disabled:opacity-60 ${compact ? "justify-center px-0" : "gap-3 px-4"
							} ${FOCUS}`}
					>
						<LogOut className="h-5 w-5 shrink-0" aria-hidden="true" />
						{!compact && <span>{pending ? "Logging out…" : "Logout"}</span>}
					</button>
				</div>
				</div>
			</aside>
		</>
	);
}

export default AdminSidebar;