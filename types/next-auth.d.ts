// types/next-auth.d.ts
import "next-auth";
import "next-auth/jwt";

declare module "next-auth" {
  interface User {
    id: string;
    role: string;
    canAccessWarehouse: boolean;
    canAccessZillow: boolean;
    canAccessAccounting: boolean;
    canAccessForeclosure: boolean;
    foreclosureRole: string;
    foreclosureAllowedColumns: string[];
    foreclosureCanDownload: boolean;
    foreclosureCanChangeColumnVisibility: boolean;
  }

  interface Session {
    user: {
      id: string;
      email: string;
      name: string;
      role: string;
      canAccessWarehouse: boolean;
      canAccessZillow: boolean;
      canAccessAccounting: boolean;
      canAccessForeclosure: boolean;
      foreclosureRole: string;
      foreclosureAllowedColumns: string[];
      foreclosureCanDownload: boolean;
      foreclosureCanChangeColumnVisibility: boolean;
    };
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    role: string;
    canAccessWarehouse: boolean;
    canAccessZillow: boolean;
    canAccessAccounting: boolean;
    canAccessForeclosure: boolean;
    foreclosureRole: string;
    foreclosureAllowedColumns: string[];
    foreclosureCanDownload: boolean;
    foreclosureCanChangeColumnVisibility: boolean;
  }
}
