import { useState } from "react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { useAuth } from "@/lib/AuthContext";
import {
  LayoutDashboard, Users, FileText, Briefcase, Scissors, LogOut, Menu, X
} from "lucide-react";

const ROSE = "#C2748A";
const ROSE_LIGHT = "#FDF0F3";

const navItems = [
  { label: "דשבורד",       icon: LayoutDashboard, page: "LaserDashboard" },
  { label: "לקוחות",       icon: Users,           page: "LaserCustomers" },
  { label: "טפסי בריאות",  icon: FileText,        page: "LaserHealthForms" },
  { label: "עסקאות",       icon: Briefcase,       page: "LaserDeals" },
  { label: "טיפולים",      icon: Scissors,        page: "LaserTreatments" },
];

const EXTERNAL = new Set([
  "LaserLanding", "LaserClientPortal", "LaserHealthFormWizard"
]);

export default function Layout({ children, currentPageName }) {
  const [open, setOpen] = useState(false);
  const { user, logout } = useAuth();

  if (EXTERNAL.has(currentPageName)) return <>{children}</>;

  return (
    <div className="min-h-screen flex bg-gray-50" dir="rtl">

      {/* DESKTOP SIDEBAR */}
      <aside className="hidden lg:flex fixed inset-y-0 right-0 z-50 w-60 flex-col bg-white border-l border-gray-100 shadow-sm">
        {/* Logo */}
        <div className="p-5 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full flex items-center justify-center text-white font-bold text-lg shadow"
              style={{ background: ROSE }}>
              ר
            </div>
            <div>
              <p className="font-bold text-gray-800 text-sm leading-tight">רוית ביוטי</p>
              <p className="text-xs text-gray-400">קליניקת לייזר</p>
            </div>
          </div>
          {user && (
            <div className="mt-3 flex items-center gap-2 text-xs text-gray-500">
              <div className="w-6 h-6 rounded-full flex items-center justify-center text-white text-xs"
                style={{ background: ROSE }}>
                {user.full_name?.[0] || "A"}
              </div>
              <span className="truncate">{user.full_name || user.email}</span>
              <button onClick={() => logout()} className="mr-auto text-gray-400 hover:text-red-400">
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* Nav */}
        <nav className="flex-1 p-3 space-y-0.5">
          {navItems.map((item) => {
            const active = currentPageName === item.page;
            return (
              <Link
                key={item.page}
                to={createPageUrl(item.page)}
                className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all"
                style={active
                  ? { background: ROSE_LIGHT, color: ROSE, fontWeight: 600 }
                  : { color: "#6b7280" }
                }
              >
                <item.icon className="w-4 h-4 flex-shrink-0" />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </aside>

      {/* MOBILE DRAWER */}
      {open && (
        <>
          <div className="fixed inset-0 z-40 bg-black/40 lg:hidden" onClick={() => setOpen(false)} />
          <aside className="fixed inset-y-0 right-0 z-50 w-64 flex flex-col bg-white border-l border-gray-100 lg:hidden">
            <div className="p-4 border-b border-gray-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full flex items-center justify-center text-white font-bold"
                  style={{ background: ROSE }}>ר</div>
                <span className="font-bold text-gray-800 text-sm">רוית ביוטי</span>
              </div>
              <button onClick={() => setOpen(false)} className="text-gray-400"><X className="w-5 h-5" /></button>
            </div>
            <nav className="flex-1 p-3 space-y-0.5">
              {navItems.map((item) => {
                const active = currentPageName === item.page;
                return (
                  <Link
                    key={item.page}
                    to={createPageUrl(item.page)}
                    onClick={() => setOpen(false)}
                    className="flex items-center gap-3 px-3 py-3 rounded-xl text-sm font-medium"
                    style={active ? { background: ROSE_LIGHT, color: ROSE } : { color: "#6b7280" }}
                  >
                    <item.icon className="w-5 h-5 flex-shrink-0" />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </aside>
        </>
      )}

      {/* MAIN */}
      <div className="flex-1 flex flex-col min-w-0 lg:mr-60">
        {/* Mobile header */}
        <header className="lg:hidden sticky top-0 z-30 bg-white border-b border-gray-100 px-4 flex items-center justify-between h-14">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-full flex items-center justify-center text-white text-sm font-bold"
              style={{ background: ROSE }}>ר</div>
            <span className="font-bold text-gray-800 text-sm">רוית ביוטי</span>
          </div>
          <button onClick={() => setOpen(true)} className="text-gray-500">
            <Menu className="w-5 h-5" />
          </button>
        </header>
        <main className="flex-1 overflow-auto">{children}</main>
      </div>
    </div>
  );
}
