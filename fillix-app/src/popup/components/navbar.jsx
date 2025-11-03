import React from 'react'
import { Power } from "lucide-react";

export default function Navbar({handleLogout}) {
    return (
        <div>
            <nav className="bg-white border-b border-gray-200 px-4 py-3 flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <img src="/logo.png" alt="Fillix Logo" className="h-8 w-auto" onError={(e) => (e.currentTarget.style.display = 'none')} />
                    <span className="font-bold text-lg">Fillix</span>
                </div>
                <div>
                    <button
                        onClick={handleLogout}
                        title="Logout"
                        className="flex items-center justify-start w-auto px-3.5 py-2 gap-2 bg-red-500 rounded-md text-white"
                    >
                        <Power className="w-4 h-4 text-white font-bold" />
                    </button>
                </div>
            </nav>
        </div>
    )
}
