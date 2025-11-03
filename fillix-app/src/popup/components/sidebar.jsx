import React, { useState } from "react";
import { User, Power, Menu, ChevronsLeft, ChevronsRight } from "lucide-react";

export default function Sidebar({ onLogout }) {
    const logoSrc = "/logo.png";
    const [collapsed, setCollapsed] = useState(false);
    const [mobileOpen, setMobileOpen] = useState(false);

    const SidebarContent = (
        <div className="flex flex-col h-full">
            <div className="flex items-center justify-between mb-4 px-2">
                <div className="flex items-center gap-2">
                    <img
                        src={logoSrc}
                        alt="Fillix logo"
                        className={`h-8 w-auto ${collapsed ? 'hidden md:block' : 'block'}`}
                        onError={(e) => (e.currentTarget.style.display = 'none')}
                    />
                    <span className={`${collapsed ? 'hidden' : 'font-bold text-lg'}`}>Fillix</span>
                </div>

                <div className="flex items-center gap-2">
                    {/* collapse toggle for md+ */}
                    <button
                        title={collapsed ? 'Expand' : 'Collapse'}
                        onClick={() => setCollapsed((c) => !c)}
                        className="hidden md:inline-flex items-center justify-center w-8 h-8 rounded-full hover:bg-slate-100"
                    >
                        {collapsed ? <ChevronsRight className="w-4 h-4" /> : <ChevronsLeft className="w-4 h-4" />}
                    </button>

                    {/* mobile close button */}
                    <button
                        onClick={() => setMobileOpen(false)}
                        className="md:hidden inline-flex items-center justify-center w-8 h-8 rounded-full hover:bg-slate-100"
                        aria-label="Close menu"
                    >
                        <Menu className="w-5 h-5" />
                    </button>
                </div>
            </div>

            <nav className="flex flex-col gap-2 mt-2 px-1">
                <a
                    href="#/formDetails"
                    title="FormDetails"
                    className="flex items-center text-gray-900 px-3 py-2 rounded-md hover:bg-gray-100 transition-colors gap-3"
                >
                    <User className="w-5 h-5" />
                    <span className={`${collapsed ? 'hidden' : ''}`}>Profile</span>
                </a>
            </nav>

            <div className="mt-auto px-1">
                <button
                    onClick={onLogout}
                    title="Logout"
                    className="flex items-center justify-start w-full px-3.5 py-2 gap-2 bg-red-500 rounded-md text-white"
                >
                    <Power className="w-4 h-4 text-white font-bold" />
                    <span className={`${collapsed ? 'hidden' : ''}`}>Logout</span>
                </button>
            </div>
        </div>
    );

    return (
        <>
            {/* Mobile hamburger */}
            <button
                className="md:hidden fixed top-3 left-3 z-50 inline-flex items-center justify-center p-2 rounded-md bg-white shadow"
                onClick={() => setMobileOpen(true)}
                aria-label="Open menu"
            >
                <Menu className="w-5 h-5" />
            </button>

            {/* Desktop / persistent sidebar */}
            <aside
                className={`hidden md:flex flex-col h-screen p-4 border-r border-gray-200 bg-white transition-width duration-150 ${collapsed ? 'w-16' : 'w-48'}`}
            >
                {SidebarContent}
            </aside>

            {/* Mobile drawer */}
            {mobileOpen && (
                <div className="fixed inset-0 z-40 flex">
                    <div className="fixed inset-0 bg-black/40" onClick={() => setMobileOpen(false)} />
                    <div className="relative w-64 bg-white h-full shadow-xl p-4">
                        {SidebarContent}
                    </div>
                </div>
            )}
        </>
    );
}
