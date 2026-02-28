/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useState } from "react";
import { X, ChevronDown, ChevronUp } from "lucide-react";

const FORECLOSURE_COLUMNS = [
  "OwnerLName","OwnerFName","StreetNo","StreetName","StreetType",
  "City","Zip","Subdivision","Zone","TaxValue","DatePurch","PurchPrice",
  "Bedrooms","Bathrooms","HalfBathrooms","SquareFt","Stories","YrBuilt",
  "LotSize","OrigDate","MortgageAmount","OpeningBid","Mortgagee",
  "DeedBook","PageNo","AttyName","AttyNo","SubjectTo","County","Pursue",
  "Comps","Zillow","Comments","MaxBid","ZillowUrl","Source","Status",
  "AuctionCom","CountyAssignment",
];

interface SendInviteModalProps {
  onClose: () => void;
  onSuccess: () => void;
}

export default function SendInviteModal({ onClose, onSuccess }: SendInviteModalProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [showForeclosureCols, setShowForeclosureCols] = useState(false);

  const [form, setForm] = useState({
    email: "",
    role: "STAFF" as string,
    // Level-1: app access
    canAccessWarehouse: false,
    canAccessZillow: false,
    canAccessAccounting: false,
    canAccessForeclosure: false,
    // Level-2: foreclosure
    foreclosureRole: "STAFF" as string,
    foreclosureAllowedColumns: [] as string[],
    foreclosureCanDownload: false,
    foreclosureCanChangeColumnVisibility: false,
  });

  // Automatically set global role based on warehouse selection
  const handleWarehouseRoleChange = (warehouseRole: string) => {
    setForm((prev) => ({ ...prev, role: warehouseRole }));
  };

  const toggleColumn = (col: string) => {
    setForm((prev) => ({
      ...prev,
      foreclosureAllowedColumns: prev.foreclosureAllowedColumns.includes(col)
        ? prev.foreclosureAllowedColumns.filter((c) => c !== col)
        : [...prev.foreclosureAllowedColumns, col],
    }));
  };

  const toggleAllColumns = () => {
    setForm((prev) => ({
      ...prev,
      foreclosureAllowedColumns:
        prev.foreclosureAllowedColumns.length === FORECLOSURE_COLUMNS.length
          ? []
          : [...FORECLOSURE_COLUMNS],
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    // Derive the global role:
    // - If admin toggle → ADMIN
    // - If warehouse selected → use the warehouse role (WAREHOUSE/DRIVER/MANAGER)
    // - Otherwise → STAFF
    let finalRole = form.role;
    if (!form.canAccessWarehouse && finalRole !== "ADMIN") {
      finalRole = "STAFF";
    }

    try {
      const res = await fetch("/api/invites/send", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, role: finalRole }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to send invite");

      setSuccess(true);
      setTimeout(() => {
        onSuccess();
        onClose();
      }, 2000);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4 overflow-y-auto text-black">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl my-4">
        {/* Header */}
        <div className="flex justify-between items-center p-6 border-b">
          <div>
            <h2 className="text-xl font-bold text-gray-900">Send Invite</h2>
            <p className="text-sm text-gray-500 mt-0.5">
              The user will receive an email to set their password.
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X size={22} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Email */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Email Address <span className="text-red-500">*</span>
            </label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-sm"
              placeholder="user@example.com"
              required
            />
          </div>

          {/* Make Admin */}
          <div className="flex items-center gap-3 p-3 bg-purple-50 border border-purple-200 rounded-lg">
            <input
              type="checkbox"
              id="isAdmin"
              checked={form.role === "ADMIN"}
              onChange={(e) =>
                setForm((prev) => ({
                  ...prev,
                  role: e.target.checked ? "ADMIN" : "STAFF",
                }))
              }
              className="h-4 w-4 text-purple-600 rounded"
            />
            <label htmlFor="isAdmin" className="text-sm font-medium text-purple-800 cursor-pointer">
              Super Admin — can manage all users and access all apps
            </label>
          </div>

          {form.role !== "ADMIN" && (
            <>
              {/* ── Level 1: App Access ─────────────────────────────────── */}
              <div>
                <h3 className="text-sm font-semibold text-gray-900 mb-3 flex items-center gap-2">
                  <span className="bg-blue-100 text-blue-700 px-2 py-0.5 rounded text-xs font-bold">
                    Level 1
                  </span>
                  App Access
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  {/* Warehouse */}
                  <div
                    className={`border rounded-lg p-3 cursor-pointer transition-colors ${
                      form.canAccessWarehouse
                        ? "border-indigo-400 bg-indigo-50"
                        : "border-gray-200 hover:border-gray-300"
                    }`}
                  >
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={form.canAccessWarehouse}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            canAccessWarehouse: e.target.checked,
                            role: e.target.checked ? "WAREHOUSE" : "STAFF",
                          }))
                        }
                        className="h-4 w-4 text-indigo-600 rounded"
                      />
                      <span className="text-sm font-medium text-gray-800">
                        🏭 Warehouse
                      </span>
                    </label>
                    {form.canAccessWarehouse && (
                      <select
                        value={form.role}
                        onChange={(e) => handleWarehouseRoleChange(e.target.value)}
                        className="mt-2 w-full text-xs border border-gray-200 rounded px-2 py-1.5 bg-white"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <option value="WAREHOUSE">Warehouse Staff</option>
                        <option value="DRIVER">Driver</option>
                        <option value="MANAGER">Manager</option>
                      </select>
                    )}
                  </div>

                  {/* Property Search */}
                  <div
                    className={`border rounded-lg p-3 cursor-pointer transition-colors ${
                      form.canAccessZillow
                        ? "border-indigo-400 bg-indigo-50"
                        : "border-gray-200 hover:border-gray-300"
                    }`}
                  >
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={form.canAccessZillow}
                        onChange={(e) =>
                          setForm({ ...form, canAccessZillow: e.target.checked })
                        }
                        className="h-4 w-4 text-indigo-600 rounded"
                      />
                      <span className="text-sm font-medium text-gray-800">
                        🏠 Property Search
                      </span>
                    </label>
                  </div>

                  {/* Accounting */}
                  <div
                    className={`border rounded-lg p-3 cursor-pointer transition-colors ${
                      form.canAccessAccounting
                        ? "border-indigo-400 bg-indigo-50"
                        : "border-gray-200 hover:border-gray-300"
                    }`}
                  >
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={form.canAccessAccounting}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            canAccessAccounting: e.target.checked,
                          })
                        }
                        className="h-4 w-4 text-indigo-600 rounded"
                      />
                      <span className="text-sm font-medium text-gray-800">
                        📊 Accounting
                      </span>
                    </label>
                  </div>

                  {/* Foreclosure */}
                  <div
                    className={`border rounded-lg p-3 cursor-pointer transition-colors ${
                      form.canAccessForeclosure
                        ? "border-indigo-400 bg-indigo-50"
                        : "border-gray-200 hover:border-gray-300"
                    }`}
                  >
                    <label className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={form.canAccessForeclosure}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            canAccessForeclosure: e.target.checked,
                          })
                        }
                        className="h-4 w-4 text-indigo-600 rounded"
                      />
                      <span className="text-sm font-medium text-gray-800">
                        🏚️ Foreclosure
                      </span>
                    </label>
                  </div>
                </div>
              </div>

              {/* ── Level 2: Foreclosure Permissions ───────────────────── */}
              {form.canAccessForeclosure && (
                <div className="border border-orange-200 rounded-lg overflow-hidden">
                  <div className="bg-orange-50 px-4 py-3 flex items-center gap-2">
                    <span className="bg-orange-200 text-orange-800 px-2 py-0.5 rounded text-xs font-bold">
                      Level 2
                    </span>
                    <span className="text-sm font-semibold text-orange-900">
                      Foreclosure Permissions
                    </span>
                  </div>
                  <div className="p-4 space-y-4">
                    {/* Foreclosure Role */}
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        Foreclosure Role
                      </label>
                      <select
                        value={form.foreclosureRole}
                        onChange={(e) => {
                          const isForeclosureAdmin = e.target.value === "ADMIN";
                          setForm({
                            ...form,
                            foreclosureRole: e.target.value,
                            // Auto-grant all permissions when foreclosure admin
                            foreclosureCanDownload: isForeclosureAdmin ? true : form.foreclosureCanDownload,
                            foreclosureCanChangeColumnVisibility: isForeclosureAdmin ? true : form.foreclosureCanChangeColumnVisibility,
                            foreclosureAllowedColumns: isForeclosureAdmin ? [...FORECLOSURE_COLUMNS] : form.foreclosureAllowedColumns,
                          });
                        }}
                        className="w-full text-sm border border-gray-300 rounded-lg px-3 py-2"
                      >
                        <option value="STAFF">Staff</option>
                        <option value="ADMIN">Admin (full access)</option>
                      </select>
                    </div>

                    {/* Only show granular permissions for STAFF — ADMIN gets everything */}
                    {form.foreclosureRole !== "ADMIN" && (
                      <>
                    {/* Global Permissions */}
                    <div className="flex gap-6">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={form.foreclosureCanDownload}
                          onChange={(e) =>
                            setForm({
                              ...form,
                              foreclosureCanDownload: e.target.checked,
                            })
                          }
                          className="h-4 w-4 text-indigo-600 rounded"
                        />
                        <span className="text-sm text-gray-700">
                          Can Download Excel
                        </span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={form.foreclosureCanChangeColumnVisibility}
                          onChange={(e) =>
                            setForm({
                              ...form,
                              foreclosureCanChangeColumnVisibility:
                                e.target.checked,
                            })
                          }
                          className="h-4 w-4 text-indigo-600 rounded"
                        />
                        <span className="text-sm text-gray-700">
                          Can Hide/Show Columns
                        </span>
                      </label>
                    </div>

                    {/* Column Access */}
                    <div>
                      <button
                        type="button"
                        className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2"
                        onClick={() =>
                          setShowForeclosureCols((v) => !v)
                        }
                      >
                        {showForeclosureCols ? (
                          <ChevronUp size={16} />
                        ) : (
                          <ChevronDown size={16} />
                        )}
                        Editable Columns (
                        {form.foreclosureAllowedColumns.length}/
                        {FORECLOSURE_COLUMNS.length} selected)
                      </button>

                      {showForeclosureCols && (
                        <div className="border rounded-lg p-3 bg-gray-50">
                          {/* Select All */}
                          <label className="flex items-center gap-2 mb-3 cursor-pointer border border-gray-300 rounded px-2 py-1.5 w-fit bg-white">
                            <input
                              type="checkbox"
                              checked={
                                form.foreclosureAllowedColumns.length ===
                                FORECLOSURE_COLUMNS.length
                              }
                              onChange={toggleAllColumns}
                              className="h-4 w-4 text-indigo-600 rounded"
                            />
                            <span className="text-xs font-medium">
                              Select All
                            </span>
                          </label>
                          <div className="grid grid-cols-3 gap-1.5 max-h-48 overflow-y-auto">
                            {FORECLOSURE_COLUMNS.map((col) => (
                              <label
                                key={col}
                                className="flex items-center gap-1 border rounded px-1.5 py-1 text-xs cursor-pointer hover:bg-white bg-white"
                              >
                                <input
                                  type="checkbox"
                                  checked={form.foreclosureAllowedColumns.includes(
                                    col
                                  )}
                                  onChange={() => toggleColumn(col)}
                                  className="h-3 w-3 text-indigo-600 rounded"
                                />
                                <span className="font-mono truncate">{col}</span>
                              </label>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                      </>
                    )}

                    {/* ADMIN summary */}
                    {form.foreclosureRole === "ADMIN" && (
                      <div className="text-xs text-green-700 bg-green-50 border border-green-200 rounded-lg px-3 py-2">
                        ✅ Foreclosure Admin gets full access — download, column visibility, and all editable columns are granted automatically.
                      </div>
                    )}
                  </div>
                </div>
              )}
            </>
          )}

          {error && (
            <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm">
              {error}
            </div>
          )}

          {success && (
            <div className="bg-green-50 text-green-700 p-3 rounded-lg text-sm">
              ✅ Invitation sent successfully!
            </div>
          )}

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2.5 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || success}
              className="flex-1 bg-indigo-600 text-white px-4 py-2.5 rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors disabled:opacity-50"
            >
              {loading ? "Sending…" : "Send Invitation"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
