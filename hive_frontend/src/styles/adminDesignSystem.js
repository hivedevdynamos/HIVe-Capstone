// ─── HIVe Admin Design System ─────────────────────────────────────────────────
// Single source of truth for all admin UI patterns.
// Import what you need: import { COLORS, TEXT, DS } from '../styles/adminDesignSystem.js'

// ─── COLORS ───────────────────────────────────────────────────────────────────
export const COLORS = {
    // Primary
    primary:        '#8A1B1B',
    primaryDark:    '#6d1515',
    primaryLight:   '#F7DCDC',
    primaryBorder:  '#ead8d8',
    primaryFill:    '#f3d3d3',

    // Background
    pageBg:         '#FFF9F9',
    cardBg:         '#FFFFFF',
    sidebarBg:      '#F0E1E1',

    // Table
    tableHeader:    '#8BEB9E',
    tableRowAlt:    '#E8F5E9',

    // Clinic (green)
    clinic:         '#2d5016',
    clinicDark:     '#1f3510',
    clinicLight:    '#e8f3eb',
    clinicBorder:   '#dae8dd',

    // Status
    statusActive:       '#317C40',
    statusPending:      '#9d5d1a',
    statusApproved:     '#0891B2',
    statusDisabled:     '#555555',
    statusDeactivated:  '#333333',

    // Text
    textPrimary:    '#333333',
    textMuted:      '#666666',
    textFaint:      '#999999',

    // Action
    viewBtn:        '#FF6B6B',
    viewBtnHover:   '#ff5252',

    // Modal (dark — destructive actions)
    modalBg:        '#2a2a2a',
    modalSurface:   '#222222',
    modalBorder:    '#444444',
    modalText:      '#b0b0b0',
    modalDanger:    '#dc3545',
    modalDangerHover: '#c82333',
};

// ─── TEXT ─────────────────────────────────────────────────────────────────────
export const TEXT = {
    pageTitle:      'text-2xl font-extrabold text-[#8A1B1B]',
    sectionHeader:  'text-base font-semibold',          // color applied per context
    cardLabel:      'text-xs text-[#666] uppercase tracking-wide font-medium',
    tableHead:      'text-sm font-semibold',
    tableCell:      'text-sm text-[#333]',
    tableCellMuted: 'text-sm text-[#666]',
    badge:          'text-xs font-semibold',
    breadcrumbLink: 'text-sm font-semibold text-[#8A1B1B] hover:underline transition',
    breadcrumbSep:  'text-sm text-[#ccc]',
    breadcrumbCurrent: 'text-sm text-[#666]',
    placeholder:    'placeholder-[#999]',   
};

// ─── COMPONENT CLASS STRINGS (DS) ─────────────────────────────────────────────
export const DS = {

    // ── Layout ────────────────────────────────────────────────────────────────
    pageWrapper:  'min-h-full bg-[#FFF9F9] px-4 md:px-8 py-6 md:py-8',
    innerWrapper: 'max-w-7xl mx-auto space-y-4 pb-8',


    // ── Cards ─────────────────────────────────────────────────────────────────
    card:
        'bg-white rounded-xl border border-[#ead8d8] shadow-sm',
    cardPadded:
        'bg-white rounded-xl border border-[#ead8d8] shadow-sm p-5',
    cardClinic:
        'bg-white rounded-xl border border-[#dae8dd] shadow-sm p-5',

    // ── Breadcrumb ────────────────────────────────────────────────────────────
    breadcrumbWrapper:
        'flex items-center gap-2 px-1 pb-2',

    // ── Buttons ───────────────────────────────────────────────────────────────
    // Primary (red)
    btnPrimary:
        'flex items-center gap-2 bg-[#8A1B1B] hover:bg-[#6d1515] text-white px-4 py-2 rounded-lg text-sm font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed',
    // Outline
    btnOutline:
        'flex items-center gap-2 border border-[#8A1B1B] text-[#8A1B1B] px-4 py-2 rounded-lg text-sm font-semibold hover:bg-[#f3d3d3] transition disabled:opacity-50',
    // Back (text only — breadcrumb handles context)
    btnBack:
        'flex items-center gap-2 text-sm font-semibold text-[#8A1B1B] hover:underline transition',
    // Clinic primary (green)
    btnClinic:
        'flex items-center gap-2 bg-[#2d5016] hover:bg-[#1f3510] text-white px-4 py-2 rounded-lg text-sm font-semibold transition disabled:opacity-50',
    // Enable (green)
    btnEnable:
        'flex items-center gap-2 bg-[#317C40] hover:bg-[#265a32] text-white px-4 py-2 rounded-lg text-sm font-semibold transition disabled:opacity-50',
    // View (coral — intentional)
    btnView:
        'bg-[#FF6B6B] hover:bg-[#ff5252] text-white px-3 py-1 rounded-full text-xs font-semibold transition',
    // Reset
    btnReset:
        'flex items-center gap-2 bg-[#8A1B1B] hover:bg-[#6d1515] text-white px-4 py-2 rounded-lg text-sm font-semibold transition',

    // ── Forms ─────────────────────────────────────────────────────────────────
    searchWrapper:
        'relative',
    searchInput:
        'w-full pl-10 pr-4 py-2 rounded-lg border border-[#ead8d8] bg-white text-sm text-[#333] placeholder-[#999] focus:outline-none focus:ring-2 focus:ring-[#8A1B1B]',
    selectInput:
        'px-4 py-2 rounded-lg border border-[#ead8d8] bg-white text-sm text-[#333] cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#8A1B1B]',
    filterRow:
        'flex flex-wrap gap-3 items-center',
    filterIcon:
        'text-[#8A1B1B] w-5 h-5 flex-shrink-0',
    countBadge:
        'bg-[#f3d3d3] border border-[#ead8d8] px-4 py-2 rounded-lg text-sm text-[#8A1B1B] font-semibold',

    // ── Table ─────────────────────────────────────────────────────────────────
    tableWrapper:
        'bg-white rounded-xl overflow-hidden border border-[#ead8d8] shadow-sm',
    tableScroll:
        'overflow-x-auto',
    table:
        'w-full',
    tableHeadRow:
        'bg-[#8BEB9E] text-[#333]',
    tableHeadCell:
        'px-4 py-3 text-left text-sm font-semibold',
    tableRowEven:
        'border-t border-[#ead8d8] bg-[#E8F5E9]/50 hover:bg-[#E8F5E9]/70 transition',
    tableRowOdd:
        'border-t border-[#ead8d8] bg-white hover:bg-[#E8F5E9]/70 transition',
    tableCell:
        'px-4 py-3 text-sm text-[#333]',
    tableCellMuted:
        'px-4 py-3 text-sm text-[#666]',
    tableEmpty:
        'p-8 text-center text-sm text-[#999]',
    tableError:
        'p-8 text-center text-sm text-red-500',
    tableLoading:
        'p-8 text-center text-sm text-[#8A1B1B]',

    // ── Pagination ────────────────────────────────────────────────────────────
    paginationWrapper:
        'bg-[#FFF9F9] px-4 py-3 border-t border-[#ead8d8] flex items-center justify-between',
    paginationText:
        'text-sm text-[#666]',
    paginationBtn:
        'p-1 rounded border border-[#ead8d8] hover:bg-[#f3d3d3] disabled:opacity-50 disabled:cursor-not-allowed transition',

    // ── Status Badges ─────────────────────────────────────────────────────────
    // User statuses
    userStatus: {
        active:      'bg-[#317C40] text-white px-3 py-1 rounded-full text-xs font-semibold',
        pending:     'bg-[#9d5d1a] text-white px-3 py-1 rounded-full text-xs font-semibold',
        approved:    'bg-[#0891B2] text-white px-3 py-1 rounded-full text-xs font-semibold',
        disabled:    'bg-[#555555] text-white px-3 py-1 rounded-full text-xs font-semibold',
        deactivated: 'bg-[#333333] text-white px-3 py-1 rounded-full text-xs font-semibold',
        disapproved: 'bg-[#8A1B1B] text-white px-3 py-1 rounded-full text-xs font-semibold',
    },
    // Clinic statuses
    clinicStatus: {
        pending:         'bg-[#0891B2] text-white px-3 py-1 rounded-full text-xs font-semibold',
        active:          'bg-[#317C40] text-white px-3 py-1 rounded-full text-xs font-semibold',
        pending_changes: 'bg-[#F59E0B] text-white px-3 py-1 rounded-full text-xs font-semibold',
        deactivated:     'bg-[#555555] text-white px-3 py-1 rounded-full text-xs font-semibold',
        disapproved: 'bg-[#8A1B1B] text-white px-3 py-1 rounded-full text-xs font-semibold',
    },

    // ── Role Label (top-right badge on detail pages) ───────────────────────
    roleBadgePrimary:
        'text-sm font-semibold text-white bg-[#8A1B1B] px-5 py-1.5 rounded-full',
    roleBadgeClinic:
        'text-sm font-semibold text-white bg-[#2d5016] px-5 py-1.5 rounded-full',

    // ── Profile Header (detail pages) ─────────────────────────────────────
    profileAvatar:
        'w-20 h-20 rounded-full bg-[#f3d3d3] flex items-center justify-center flex-shrink-0',
    profileAvatarClinic:
        'w-20 h-20 rounded-lg bg-[#e8f3eb] flex items-center justify-center flex-shrink-0',
    profileName:
        'text-xl font-bold text-[#333]',
    profileUsername:
        'text-sm text-[#666] mt-0.5',

    // ── Info Grid (detail pages) ───────────────────────────────────────────
    infoGrid:
        'grid grid-cols-1 md:grid-cols-2 gap-4',
    infoItem:
        'flex items-start gap-3',
    infoIcon:
        'w-5 h-5 mt-0.5 flex-shrink-0',
    infoLabel:
        'text-xs text-[#666]',
    infoValue:
        'text-sm font-semibold text-[#333] truncate',

    // ── Section Divider ────────────────────────────────────────────────────
    divider:
        'border-t border-[#ead8d8]',
    dividerClinic:
        'border-t border-[#dae8dd]',

    // ── Notification Type Tags ─────────────────────────────────────────────
    notifTag: {
        Clinic:         'inline-flex items-center bg-[#dcfce7] text-[#166534] px-2 py-1 rounded-full text-xs font-semibold',
        Community:      'inline-flex items-center bg-[#fef9c3] text-[#854d0e] px-2 py-1 rounded-full text-xs font-semibold',
        Report:         'inline-flex items-center bg-[#f3e8ff] text-[#6b21a8] px-2 py-1 rounded-full text-xs font-semibold',
        'Data Request': 'inline-flex items-center bg-[#ffe4e6] text-[#9f1239] px-2 py-1 rounded-full text-xs font-semibold',
        Feedback:       'inline-flex items-center bg-[#fef9c3] text-[#854d0e] px-2 py-1 rounded-full text-xs font-semibold',
        System:         'inline-flex items-center bg-[#f1f5f9] text-[#475569] px-2 py-1 rounded-full text-xs font-semibold',
        'Public Data':     'inline-flex items-center bg-[#dbeafe] text-[#1e40af] px-2 py-1 rounded-full text-xs font-semibold',
        Submission:      'inline-flex items-center bg-[#ccfbf1] text-[#115e59] px-2 py-1 rounded-full text-xs font-semibold',
        'Official Post': 'inline-flex items-center bg-[#ffedd5] text-[#9a3412] px-2 py-1 rounded-full text-xs font-semibold',
    },

    // ── Activity Action Tags ───────────────────────────────────────────────
    activityAction: {
        add:        'inline-flex items-center bg-[#dcfce7] text-[#166534] px-2 py-1 rounded-full text-xs font-semibold',
        update:     'inline-flex items-center bg-[#dbeafe] text-[#1e40af] px-2 py-1 rounded-full text-xs font-semibold',
        delete:     'inline-flex items-center bg-[#fee2e2] text-[#991b1b] px-2 py-1 rounded-full text-xs font-semibold',
        activate:   'inline-flex items-center bg-[#d1fae5] text-[#065f46] px-2 py-1 rounded-full text-xs font-semibold',
        deactivate: 'inline-flex items-center bg-[#fef3c7] text-[#92400e] px-2 py-1 rounded-full text-xs font-semibold',
        approve:    'inline-flex items-center bg-[#d1fae5] text-[#065f46] px-2 py-1 rounded-full text-xs font-semibold',
        disapprove: 'inline-flex items-center bg-[#fee2e2] text-[#991b1b] px-2 py-1 rounded-full text-xs font-semibold',
        export:     'inline-flex items-center bg-[#f3e8ff] text-[#6b21a8] px-2 py-1 rounded-full text-xs font-semibold',
    },
};

// ─── DISPLAY MAPS ─────────────────────────────────────────────────────────────
export const USER_STATUS_DISPLAY = {
    active:      'Active',
    pending:     'Pending',
    approved:    'Approved — Awaiting Verification',
    disabled:    'Disabled',
    deactivated: 'Deactivated',
    disapproved: 'Disapproved',
};

export const CLINIC_STATUS_DISPLAY = {
    pending:         'Pending Approval',
    active:          'Active',
    pending_changes: 'Pending Changes',
    disabled:    'Disabled',
    deactivated:     'Deactivated',
    disapproved: 'Disapproved',
};

// ─── HELPERS ──────────────────────────────────────────────────────────────────
export const formatDate = (dateString, withTime = false) => {
    if (!dateString) return '—';
    return new Date(dateString).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        ...(withTime && { hour: '2-digit', minute: '2-digit' }),
    });
};