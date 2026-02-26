"use client";

import { useSession, signOut } from "next-auth/react";
import { useState } from "react";
import { Menu, X, Users } from "lucide-react";

type AppTab = {
  name: string;
  subdomain: string;
  // null = no role restriction (admin sees all)
  accessKey?: string | null;
  adminOnly?: boolean;
};

// Tabs that point to iframe sub-apps
const iframeTabs: AppTab[] = [
  { name: "Warehouse",       subdomain: "warehouse",   accessKey: "canAccessWarehouse" },
  { name: "Property Search", subdomain: "zillow",      accessKey: "canAccessZillow" },
  { name: "Accounting",      subdomain: "accounting",  accessKey: "canAccessAccounting" },
  { name: "Foreclosure",     subdomain: "foreclosure", accessKey: "canAccessForeclosure" },
];

// Management tab (no iframe – rendered inside dashboard)
const managementTab: AppTab = {
  name: "User Management",
  subdomain: "users",
  adminOnly: true,
};

type UnifiedNavbarProps = {
  activeTab: string;
  onTabChange: (subdomain: string) => void;
};

export default function UnifiedNavbar({
  activeTab,
  onTabChange,
}: UnifiedNavbarProps) {
  const { data: session } = useSession();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  if (!session) return null;

  const userRole = session.user.role;
  const isAdmin = userRole === "ADMIN";

  // Warehouse roles always have warehouse access (legacy users before explicit flags)
  const isWarehouseRole =
    userRole === "MANAGER" || userRole === "WAREHOUSE" || userRole === "DRIVER";

  // Build list of allowed iframe tabs based on role / access flags
  const allowedIframeTabs = iframeTabs.filter((tab) => {
    if (isAdmin) return true; // admin sees everything
    if (tab.subdomain === "warehouse" && isWarehouseRole) return true; // role-based grant
    if (!tab.accessKey) return true;
    return (session.user as Record<string, unknown>)[tab.accessKey] === true;
  });

  // Also include User Management tab if admin
  const allTabs: AppTab[] = [
    ...allowedIframeTabs,
    ...(isAdmin ? [managementTab] : []),
  ];

  return (
    <nav className="bg-white shadow-sm border-b">
      <div className="max-w-full px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-14">
          {/* Brand + tabs */}
          <div className="flex">
            <div className="flex-shrink-0 flex items-center">
              <h1 className="text-lg font-bold text-gray-900">ACE Homes</h1>
            </div>

            {/* Desktop tabs */}
            <div className="hidden sm:ml-8 sm:flex sm:space-x-1">
              {allTabs.map((tab) => (
                <button
                  key={tab.subdomain}
                  onClick={() => onTabChange(tab.subdomain)}
                  className={`cursor-pointer inline-flex items-center gap-1.5 px-3 py-2 border-b-2 text-sm font-medium transition-colors ${
                    activeTab === tab.subdomain
                      ? "border-blue-500 text-gray-900"
                      : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
                  }`}
                >
                  {tab.subdomain === "users" && <Users size={14} />}
                  {tab.name}
                </button>
              ))}
            </div>
          </div>

          {/* User info & logout */}
          <div className="flex items-center space-x-4">
            <div className="text-sm hidden sm:block">
              <span className="text-gray-700">{session.user.name}</span>
              <span className="ml-2 text-gray-400 text-xs">
                ({session.user.role})
              </span>
            </div>
            <button
              onClick={() => signOut({ callbackUrl: "/login" })}
              className="text-sm text-blue-600 hover:text-blue-800"
            >
              Logout
            </button>
          </div>

          {/* Mobile menu button */}
          <div className="flex items-center sm:hidden">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="text-gray-700"
            >
              {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile menu */}
      {mobileMenuOpen && (
        <div className="sm:hidden border-t">
          <div className="pt-2 pb-3 space-y-1">
            {allTabs.map((tab) => (
              <button
                key={tab.subdomain}
                onClick={() => {
                  onTabChange(tab.subdomain);
                  setMobileMenuOpen(false);
                }}
                className={`flex items-center gap-2 w-full text-left px-4 py-2 text-base font-medium ${
                  activeTab === tab.subdomain
                    ? "bg-blue-50 text-blue-700"
                    : "text-gray-700 hover:bg-gray-50"
                }`}
              >
                {tab.subdomain === "users" && <Users size={16} />}
                {tab.name}
              </button>
            ))}
          </div>
        </div>
      )}
    </nav>
  );
}
