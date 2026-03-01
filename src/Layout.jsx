import React from "react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";

const navItems = [
  { label: "Home", page: "Home", icon: (active) => (
    <svg viewBox="0 0 24 24" fill={active ? "#5a9e52" : "none"} stroke={active ? "#5a9e52" : "#9ca3af"} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-6 h-6">
      <path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/>
    </svg>
  )},
  { label: "Pantry", page: "Pantry", icon: (active) => (
    <svg viewBox="0 0 24 24" fill="none" stroke={active ? "#5a9e52" : "#9ca3af"} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-6 h-6">
      <path d="M6 2L3 6v14a2 2 0 002 2h14a2 2 0 002-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 01-8 0"/>
    </svg>
  )},
  { label: "Wellness", page: "Wellness", icon: (active) => (
    <svg viewBox="0 0 24 24" fill="none" stroke={active ? "#5a9e52" : "#9ca3af"} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-6 h-6">
      <path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z"/>
    </svg>
  )},
  { label: "Discover", page: "Recommendations", icon: (active) => (
    <svg viewBox="0 0 24 24" fill="none" stroke={active ? "#5a9e52" : "#9ca3af"} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-6 h-6">
      <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
    </svg>
  )},
  { label: "Exchange", page: "Exchange", icon: (active) => (
    <svg viewBox="0 0 24 24" fill="none" stroke={active ? "#5a9e52" : "#9ca3af"} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-6 h-6">
      <polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 014-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 01-4 4H3"/>
    </svg>
  )},
  { label: "Me", page: "Profile", icon: (active) => (
    <svg viewBox="0 0 24 24" fill="none" stroke={active ? "#5a9e52" : "#9ca3af"} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-6 h-6">
      <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/>
    </svg>
  )},
];

const hideNavPages = ["ScanReceipt", "LogMeal", "Donate", "ShareRecipe"];

export default function Layout({ children, currentPageName }) {
  const hideNav = hideNavPages.includes(currentPageName);

  return (
    <div className="min-h-screen" style={{ backgroundColor: "#f9f9f9" }}>
      <main className={hideNav ? "" : "pb-20"}>{children}</main>

      {!hideNav && (
        <nav className="fixed bottom-0 left-0 right-0 z-50 bg-white border-t border-gray-100">
          <div className="flex items-center justify-around px-2 py-2 max-w-lg mx-auto">
            {navItems.map((item) => {
              const isActive = currentPageName === item.page;
              return (
                <Link
                  key={item.page}
                  to={createPageUrl(item.page)}
                  className="flex flex-col items-center gap-0.5 px-3 py-1.5"
                >
                  {item.icon(isActive)}
                  <span className={`text-[10px] font-semibold ${isActive ? "text-green-700" : "text-gray-400"}`} style={isActive ? {color:"#5a9e52"} : {}}>
                    {item.label}
                  </span>
                </Link>
              );
            })}
          </div>
        </nav>
      )}
    </div>
  );
}