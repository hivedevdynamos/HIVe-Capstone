import {
    LayoutDashboard, BarChart3, Database, FileText, Users,
    Inbox, Megaphone, UserPlus, Settings,
} from "lucide-react";

// One source of truth: drives the sidebar, the navbar title/subtitle and active states.
export const ADMIN_NAV = [
    {
        to: "/admin/dashboard", label: "Dashboard", icon: LayoutDashboard,
        title: "Admin Dashboard", subtitle: "Monitor system activity and notifications",
    },
    {
        to: "/admin/analytics", label: "Player Analytics", icon: BarChart3,
        title: "Player Analytics", subtitle: "Explore behavioral risk assessments and session insights",
    },
    {
        to: "/admin/data", label: "Public Data", icon: Database,
        title: "Public Data", subtitle: "Manage DOH HIV/AIDS case datasets",
    },
    {
        to: "/admin/reports", label: "Reports", icon: FileText,
        title: "Reports", subtitle: "View and export aggregated behavioral risk reports",
    },
    {
        label: "Accounts", icon: Users, title: "Accounts", base: "/admin/accounts",
        children: [
            {
                to: "/admin/accounts/clinic", label: "Clinic",
                subtitle: "Manage clinic account registrations and approvals"
            },
            {
                to: "/admin/accounts/community", label: "Community",
                subtitle: "Manage community user accounts and access"
            },
        ],
    },
    {
        to: "/admin/submission", label: "Submissions", icon: Inbox,
        title: "Submissions", subtitle: "Review data requests and user feedback",
    },
    {
        to: "/admin/post", label: "Official Posts", icon: Megaphone,
        title: "Official Posts", subtitle: "Publish and manage health advisories and announcements",
    },
    {
        to: "/admin/invite", label: "Add Admin Account", icon: UserPlus,
        title: "Add Admin Account", subtitle: "Invite and register new administrator accounts",
    },
];

export const ADMIN_SETTINGS = {
    to: "/admin/settings", label: "Settings", icon: Settings,
    title: "Settings", subtitle: "Configure app and account preferences",
};

const FALLBACK = ADMIN_NAV[0];

export function getPageMeta(pathname = "") {
    const flat = [...ADMIN_NAV.flatMap((i) => i.children ?? [i]), ADMIN_SETTINGS];
    const hit = flat.find((i) => pathname === i.to || pathname.startsWith(`${i.to}/`));
    const parent = ADMIN_NAV.find((i) => i.children?.includes(hit));
    return {
        title: hit?.title ?? parent?.title ?? FALLBACK.title,
        subtitle: hit?.subtitle ?? FALLBACK.subtitle,
    };
}