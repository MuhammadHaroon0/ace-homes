/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useEffect, useState } from "react";
import { Mail, Pencil, Trash2, RefreshCw, UserPlus, Users as UsersIcon, Printer as PrinterIcon } from "lucide-react";
import SendInviteModal from "@/components/user-management/SendInviteModal";
import EditPermissionsModal from "@/components/user-management/EditPermissionsModal";
import PrinterManagementPanel from "@/components/user-management/PrinterManagementPanel";

interface ManagedUser {
  id: string;
  name: string;
  email: string;
  role: string;
  createdAt: string;
  canAccessWarehouse: boolean;
  canAccessZillow: boolean;
  canAccessAccounting: boolean;
  canAccessForeclosure: boolean;
  foreclosureRole: string;
  foreclosureAllowedColumns: string[];
  foreclosureCanDownload: boolean;
  foreclosureCanChangeColumnVisibility: boolean;
}

const APP_BADGES: { key: keyof ManagedUser; label: string; color: string }[] = [
  { key: "canAccessWarehouse", label: "Warehouse", color: "bg-blue-100 text-blue-700" },
  { key: "canAccessZillow", label: "Property Search", color: "bg-green-100 text-green-700" },
  { key: "canAccessAccounting", label: "Accounting", color: "bg-yellow-100 text-yellow-700" },
  { key: "canAccessForeclosure", label: "Foreclosure", color: "bg-red-100 text-red-700" },
];

const ROLE_COLORS: Record<string, string> = {
  ADMIN: "bg-purple-100 text-purple-700",
  MANAGER: "bg-blue-100 text-blue-700",
  WAREHOUSE: "bg-slate-100 text-slate-700",
  DRIVER: "bg-orange-100 text-orange-700",
  STAFF: "bg-gray-100 text-gray-600",
};

type SubTab = "users" | "printers";

export default function UserManagementPage() {
  const [subTab, setSubTab] = useState<SubTab>("users");
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [loading, setLoading] = useState(false);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [editUser, setEditUser] = useState<ManagedUser | null>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/users");
      if (res.ok) {
        const data = await res.json();
        setUsers(data);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleDelete = async () => {
    if (!deleteId) return;
    setDeleteLoading(true);
    try {
      const res = await fetch("/api/users", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: deleteId }),
      });
      if (!res.ok) {
        const d = await res.json();
        alert(d.error || "Failed to delete user");
      } else {
        fetchUsers();
      }
    } finally {
      setDeleteLoading(false);
      setDeleteId(null);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      {/* Sub-tab selector */}
      <div className="mb-6 flex gap-1 border-b border-gray-200">
        <button
          onClick={() => setSubTab("users")}
          className={`flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors ${
            subTab === "users"
              ? "border-indigo-600 text-indigo-700"
              : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
          }`}
        >
          <UsersIcon size={16} />
          Users
        </button>
        <button
          onClick={() => setSubTab("printers")}
          className={`flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium border-b-2 -mb-px transition-colors ${
            subTab === "printers"
              ? "border-indigo-600 text-indigo-700"
              : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
          }`}
        >
          <PrinterIcon size={16} />
          Printers
        </button>
      </div>

      {subTab === "printers" ? (
        <PrinterManagementPanel />
      ) : (
        <>
      {/* Page Header */}
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">User Management</h1>
          <p className="text-sm text-gray-500 mt-1">
            Invite users and manage their access across all ACE Homes apps.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={fetchUsers}
            disabled={loading}
            className="flex items-center gap-1.5 px-3 py-2 text-sm border border-gray-300 rounded-lg text-gray-600 hover:bg-gray-100 transition-colors disabled:opacity-50"
          >
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
          <button
            onClick={() => setShowInviteModal(true)}
            className="flex items-center gap-1.5 px-4 py-2 text-sm bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors font-medium"
          >
            <UserPlus size={16} />
            Send Invite
          </button>
        </div>
      </div>

      {/* How it works info */}
      <div className="mb-6 bg-blue-50 border border-blue-200 rounded-lg p-4 text-sm text-blue-800">
        <strong className="block mb-1">How user onboarding works:</strong>
        <ol className="list-decimal list-inside space-y-0.5 text-blue-700">
          <li>Send an invite — the user receives an email with a secure link.</li>
          <li>They click the link, set their password, and their account is created.</li>
          <li>They log in on ACE Homes and see only the apps you've granted them access to.</li>
        </ol>
      </div>

      {/* Users Table */}
      <div className="bg-white rounded-xl border shadow-sm overflow-hidden">
        {loading && users.length === 0 ? (
          <div className="p-12 text-center text-gray-400">Loading users…</div>
        ) : users.length === 0 ? (
          <div className="p-12 text-center">
            <Mail size={40} className="mx-auto text-gray-300 mb-3" />
            <p className="text-gray-500">No users yet. Send the first invite!</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-gray-50 border-b text-xs uppercase tracking-wide text-gray-500">
                <tr>
                  <th className="px-5 py-3">User</th>
                  <th className="px-5 py-3">Global Role</th>
                  <th className="px-5 py-3">App Access</th>
                  <th className="px-5 py-3">Foreclosure Perms</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {users.map((user) => (
                  <tr key={user.id} className="hover:bg-gray-50 transition-colors">
                    {/* User Info */}
                    <td className="px-5 py-4">
                      <div className="font-medium text-gray-900">{user.name}</div>
                      <div className="text-xs text-gray-400">{user.email}</div>
                    </td>

                    {/* Global Role */}
                    <td className="px-5 py-4">
                      <span
                        className={`px-2 py-0.5 rounded text-xs font-semibold ${
                          ROLE_COLORS[user.role] || "bg-gray-100 text-gray-600"
                        }`}
                      >
                        {user.role}
                      </span>
                    </td>

                    {/* App Access Badges */}
                    <td className="px-5 py-4">
                      <div className="flex flex-wrap gap-1.5">
                        {APP_BADGES.filter((b) => user[b.key]).map((b) => (
                          <span
                            key={b.key}
                            className={`px-2 py-0.5 rounded-full text-xs font-medium ${b.color}`}
                          >
                            {b.label}
                          </span>
                        ))}
                        {!APP_BADGES.some((b) => user[b.key]) && (
                          <span className="text-xs text-gray-400 italic">
                            No access
                          </span>
                        )}
                      </div>
                    </td>

                    {/* Foreclosure Perms */}
                    <td className="px-5 py-4">
                      {user.canAccessForeclosure ? (
                        <div className="space-y-1 text-xs text-gray-600">
                          <div>
                            Role:{" "}
                            <span className="font-medium">{user.foreclosureRole}</span>
                          </div>
                          <div>
                            Columns:{" "}
                            <span className="font-medium">
                              {user.foreclosureAllowedColumns.length}
                            </span>
                          </div>
                          <div className="flex gap-2 flex-wrap">
                            {user.foreclosureCanDownload && (
                              <span className="bg-green-100 text-green-700 px-1.5 py-0.5 rounded">
                                Download
                              </span>
                            )}
                            {user.foreclosureCanChangeColumnVisibility && (
                              <span className="bg-green-100 text-green-700 px-1.5 py-0.5 rounded">
                                Col Visibility
                              </span>
                            )}
                          </div>
                        </div>
                      ) : (
                        <span className="text-xs text-gray-300 italic">—</span>
                      )}
                    </td>

                    {/* Actions */}
                    <td className="px-5 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => setEditUser(user)}
                          className="p-1.5 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded transition-colors"
                          title="Edit permissions"
                        >
                          <Pencil size={15} />
                        </button>
                        <button
                          onClick={() => setDeleteId(user.id)}
                          className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                          title="Delete user"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ── Modals ── */}
      {showInviteModal && (
        <SendInviteModal
          onClose={() => setShowInviteModal(false)}
          onSuccess={fetchUsers}
        />
      )}

      {editUser && (
        <EditPermissionsModal
          user={editUser}
          onClose={() => setEditUser(null)}
          onSuccess={fetchUsers}
        />
      )}

      {/* Delete Confirmation */}
      {deleteId && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl p-6 max-w-sm w-full">
            <h3 className="text-lg font-bold text-gray-900 mb-2">Delete User</h3>
            <p className="text-gray-600 text-sm mb-5">
              Are you sure you want to delete this user? This action cannot be
              undone.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setDeleteId(null)}
                className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={handleDelete}
                disabled={deleteLoading}
                className="flex-1 bg-red-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-red-700 disabled:opacity-50"
              >
                {deleteLoading ? "Deleting…" : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
        </>
      )}
    </div>
  );
}
