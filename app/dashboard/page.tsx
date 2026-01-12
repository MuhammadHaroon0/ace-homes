"use client";

import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import UnifiedNavbar from "@/components/layout/UnifiedNavbar";

export default function DashboardPage() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState("warehouse");
  const [iframeKey, setIframeKey] = useState(0);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login");
    }
  }, [status, router]);

  if (status === "loading") {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-gray-600">Loading...</div>
      </div>
    );
  }

  if (!session) return null;

  const handleTabChange = (subdomain: string) => {
    setActiveTab(subdomain);
    setIframeKey((prev) => prev + 1); // Force iframe reload
  };

  // Determine subdomain URL based on environment
  const getSubdomainUrl = (subdomain: string) => {
    if (process.env.NODE_ENV === "development") {
      // Local development - use different ports
      const ports: Record<string, number | string> = {
        warehouse: 3001,
        accounting: `3001/accounting`,
        zillow: 3002,
        app3: 3003,
      };
      return `http://localhost:${ports[subdomain]}`;
    }
    // Production - use subdomains on acehomes.org
    const productionUrls: Record<string, string> = {
      zillow: "https://zillow.acehomes.org",
      warehouse: "https://warehouse.acehomes.org",
      accounting: "https://warehouse.acehomes.org/accounting",
      app3: "https://foreclosure.acehomes.org",
    };
    return productionUrls[subdomain] || `https://${subdomain}.acehomes.org`;
  };

  return (
    <div className="flex flex-col h-screen overflow-hidden">
      <UnifiedNavbar activeTab={activeTab} onTabChange={handleTabChange} />
      <div className="flex-1 overflow-hidden">
        <iframe
          key={iframeKey}
          src={getSubdomainUrl(activeTab)}
          className="w-full h-full border-0"
          title={`${activeTab} app`}
        />
      </div>
    </div>
  );
}
