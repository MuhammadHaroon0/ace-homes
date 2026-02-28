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

interface UserData {
  id: string;
  name: string;
  email: string;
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

interface EditPermissionsModalProps {
  user: UserData;
  onClose: () => void;
  onSuccess: () => void;
}

export default function EditPermissionsModal({
  user,
  onClose,
  onSuccess,
}: EditPermissionsModalProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showCols, setShowCols] = useState(false);

  const [form, setForm] = useState({ ...user });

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

  const handleSave = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to save");
      onSuccess();
      onClose();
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
            <h2 className="text-xl font-bold text-gray-900">Edit Permissions</h2>
            <p className="text-sm text-gray-500 mt-0.5">
              {form.name} &middot; {form.email}
            </p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X size={22} />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Global Role */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Global Role
            </label>
            <select
              value={form.role}
              onChange={(e) => setForm({ ...form, role: e.target.value })}
              className="w-full text-sm border border-gray-300 rounded-lg px-3 py-2.5"
            >
              <option value="ADMIN">ADMIN – Super admin</option>
              <option value="MANAGER">MANAGER – Warehouse manager</option>
              <option value="WAREHOUSE">WAREHOUSE – Warehouse staff</option>
              <option value="DRIVER">DRIVER – Warehouse driver</option>
              <option value="STAFF">STAFF – General staff</option>
            </select>
          </div>

          {/* ── Level 1: App Access ────────────────────────────────────── */}
          <div>
            <h3 className="text-sm font-semibold text-gray-900 mb-3 flex items-center gap-2">
              <span className="bg-blue-100 text-blue-700 px-2 py-0.5 rounded text-xs font-bold">
                Level 1
              </span>
              App Access
            </h3>
            <div className="grid grid-cols-2 gap-3">
              {[
                { key: "canAccessWarehouse", label: "🏭 Warehouse" },
                { key: "canAccessZillow", label: "🏠 Property Search" },
                { key: "canAccessAccounting", label: "📊 Accounting" },
                { key: "canAccessForeclosure", label: "🏚️ Foreclosure" },
              ].map(({ key, label }) => (
                <label
                  key={key}
                  className={`flex items-center gap-2 border rounded-lg p-3 cursor-pointer transition-colors ${
                    (form as any)[key]
                      ? "border-indigo-400 bg-indigo-50"
                      : "border-gray-200 hover:border-gray-300"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={(form as any)[key]}
                    onChange={(e) =>
                      setForm((prev) => ({
                        ...prev,
                        [key]: e.target.checked,
                      }))
                    }
                    className="h-4 w-4 text-indigo-600 rounded"
                  />
                  <span className="text-sm font-medium text-gray-800">
                    {label}
                  </span>
                </label>
              ))}
            </div>
          </div>

          {/* ── Level 2: Foreclosure Permissions ──────────────────────── */}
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
                    onChange={(e) =>
                      setForm({ ...form, foreclosureRole: e.target.value })
                    }
                    className="w-full text-sm border border-gray-300 rounded-lg px-3 py-2"
                  >
                    <option value="STAFF">Staff</option>
                    <option value="ADMIN">Admin</option>
                  </select>
                </div>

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
                          foreclosureCanChangeColumnVisibility: e.target.checked,
                        })
                      }
                      className="h-4 w-4 text-indigo-600 rounded"
                    />
                    <span className="text-sm text-gray-700">
                      Can Hide/Show Columns
                    </span>
                  </label>
                </div>

                {/* Editable Columns */}
                <div>
                  <button
                    type="button"
                    className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-2"
                    onClick={() => setShowCols((v) => !v)}
                  >
                    {showCols ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                    Editable Columns ({form.foreclosureAllowedColumns.length}/
                    {FORECLOSURE_COLUMNS.length} selected)
                  </button>

                  {showCols && (
                    <div className="border rounded-lg p-3 bg-gray-50">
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
                        <span className="text-xs font-medium">Select All</span>
                      </label>
                      <div className="grid grid-cols-3 gap-1.5 max-h-48 overflow-y-auto">
                        {FORECLOSURE_COLUMNS.map((col) => (
                          <label
                            key={col}
                            className="flex items-center gap-1 border rounded px-1.5 py-1 text-xs cursor-pointer hover:bg-white bg-white"
                          >
                            <input
                              type="checkbox"
                              checked={form.foreclosureAllowedColumns.includes(col)}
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
              </div>
            </div>
          )}

          {error && (
            <div className="bg-red-50 text-red-600 p-3 rounded-lg text-sm">
              {error}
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
              onClick={handleSave}
              disabled={loading}
              className="flex-1 bg-indigo-600 text-white px-4 py-2.5 rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors disabled:opacity-50"
            >
              {loading ? "Saving…" : "Save Changes"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
