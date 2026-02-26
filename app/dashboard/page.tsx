"use client";

import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import UnifiedNavbar from "@/components/layout/UnifiedNavbar";
import UserManagementPage from "@/app/dashboard/users/page";

export default function DashboardPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<string>("");
  const [iframeKey, setIframeKey] = useState(0);

  // Pick a sensible default tab once we have the session
  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login");
      return;
    }
    if (status === "authenticated" && session && !activeTab) {
      const user = session.user;

      // ADMIN sees all apps — default to warehouse (first app in the nav)
      if (user.role === "ADMIN") {
        setActiveTab("warehouse");
        return;
      }

      // Warehouse roles always have warehouse access (even before explicit flag is set)
      const hasWarehouse =
        user.canAccessWarehouse ||
        user.role === "MANAGER" ||
        user.role === "WAREHOUSE" ||
        user.role === "DRIVER";

      if (hasWarehouse) {
        setActiveTab("warehouse");
      } else if (user.canAccessZillow) {
        setActiveTab("zillow");
      } else if (user.canAccessAccounting) {
        setActiveTab("accounting");
      } else if (user.canAccessForeclosure) {
        setActiveTab("foreclosure");
      } else {
        // No app access at all
        setActiveTab("no-access");
      }
    }
  }, [status, session, activeTab, router]);

  if (status === "loading" || !activeTab) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-gray-600">Loading…</div>
      </div>
    );
  }

  if (!session) return null;

  const handleTabChange = (subdomain: string) => {
    setActiveTab(subdomain);
    setIframeKey((prev) => prev + 1);
  };

  // Determine the URL for iframe-based sub-apps
  const getSubdomainUrl = (subdomain: string) => {
    if (process.env.NODE_ENV === "development") {
      const ports: Record<string, number | string> = {
        warehouse: 3001,
        accounting: "3001/accounting",
        zillow: 3002,
        foreclosure: 3003,
      };
      return `http://localhost:${ports[subdomain]}`;
    }
    const productionUrls: Record<string, string> = {
      zillow: "https://zillow.acehomes.org",
      warehouse: "https://warehouse.acehomes.org",
      accounting: "https://warehouse.acehomes.org/accounting",
      foreclosure: "https://foreclosure.acehomes.org",
    };
    return productionUrls[subdomain] || `https://${subdomain}.acehomes.org`;
  };

  return (
    <div className="flex flex-col h-screen overflow-hidden">
      <UnifiedNavbar activeTab={activeTab} onTabChange={handleTabChange} />

      <div className="flex-1 overflow-auto">
        {activeTab === "users" ? (
          // Render User Management inline (no iframe)
          <UserManagementPage />
        ) : activeTab === "no-access" ? (
          <div className="flex flex-col items-center justify-center h-full text-center px-4">
            <div className="text-5xl mb-4">🔒</div>
            <h2 className="text-xl font-semibold text-gray-800 mb-2">No App Access</h2>
            <p className="text-gray-500 max-w-sm">
              Your account hasn&apos;t been granted access to any application yet.
              Please contact your administrator to get access.
            </p>
          </div>
        ) : (
          <iframe
            key={iframeKey}
            src={getSubdomainUrl(activeTab)}
            className="w-full h-full border-0"
            title={`${activeTab} app`}
          />
        )}
      </div>
    </div>
  );
}
