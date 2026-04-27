/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useEffect, useState } from "react";
import { Plus, Pencil, Trash2, RefreshCw, Printer as PrinterIcon, X } from "lucide-react";

interface Printer {
  id: string;
  name: string;
  printerId: string;
}

interface SelectedPrinterConfig {
  id: string;
  name: string;
  value: string | null;
  assignedTo: string | null;
}

// Apps that can be assigned a printer.
// Keep in sync with whichever apps actually consume DB-managed printers.
const SYSTEMS: { value: string; label: string }[] = [
  { value: "warehouse", label: "Warehouse" },
  { value: "foreclosure", label: "Foreclosure" },
];

export default function PrinterManagementPanel() {
  const [printers, setPrinters] = useState<Printer[]>([]);
  const [selectedPrinters, setSelectedPrinters] = useState<SelectedPrinterConfig[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Add dialog
  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState("");
  const [newPrinterId, setNewPrinterId] = useState("");
  const [savingNew, setSavingNew] = useState(false);

  // Inline edit
  const [editId, setEditId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [editPrinterId, setEditPrinterId] = useState("");

  // Delete confirm
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Per-row select dropdown value (transient)
  const [assignChoice, setAssignChoice] = useState<Record<string, string>>({});

  const fetchPrinters = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/admin/printers");
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load printers");
      setPrinters(data.printers || []);
      setSelectedPrinters(data.selectedPrinters || []);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPrinters();
  }, []);

  const handleCreate = async () => {
    if (!newName.trim() || !newPrinterId.trim()) return;
    setSavingNew(true);
    setError("");
    try {
      const res = await fetch("/api/admin/printers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newName.trim(), printerId: newPrinterId.trim() }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create printer");
      setNewName("");
      setNewPrinterId("");
      setShowAdd(false);
      fetchPrinters();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSavingNew(false);
    }
  };

  const startEdit = (p: Printer) => {
    setEditId(p.id);
    setEditName(p.name);
    setEditPrinterId(p.printerId);
  };

  const cancelEdit = () => {
    setEditId(null);
    setEditName("");
    setEditPrinterId("");
  };

  const saveEdit = async () => {
    if (!editId) return;
    setError("");
    try {
      const res = await fetch("/api/admin/printers", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: editId, name: editName, printerId: editPrinterId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update printer");
      cancelEdit();
      fetchPrinters();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleDelete = async () => {
    if (!deleteId) return;
    setDeleting(true);
    setError("");
    try {
      const res = await fetch(`/api/admin/printers?id=${encodeURIComponent(deleteId)}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to delete printer");
      setDeleteId(null);
      fetchPrinters();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setDeleting(false);
    }
  };

  const handleAssign = async (printerId: string, assignedTo: string) => {
    setError("");
    try {
      const res = await fetch("/api/admin/printers/select", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ printerId, assignedTo }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to assign printer");
      fetchPrinters();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const handleUnassign = async (assignedTo: string) => {
    setError("");
    try {
      const res = await fetch(
        `/api/admin/printers/select?assignedTo=${encodeURIComponent(assignedTo)}`,
        { method: "DELETE" },
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to unassign printer");
      fetchPrinters();
    } catch (err: any) {
      setError(err.message);
    }
  };

  return (
    <div>
      {/* Header */}
      <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
            <PrinterIcon size={20} /> Printer Configuration
          </h2>
          <p className="text-sm text-gray-500 mt-1">
            Add PrintNode printers and assign each app to the printer it should use.
            Apps read this configuration at runtime — no env changes needed.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={fetchPrinters}
            disabled={loading}
            className="flex items-center gap-1.5 px-3 py-2 text-sm border border-gray-300 rounded-lg text-gray-600 hover:bg-gray-100 transition-colors disabled:opacity-50"
          >
            <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
          <button
            onClick={() => setShowAdd(true)}
            className="flex items-center gap-1.5 px-4 py-2 text-sm bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors font-medium"
          >
            <Plus size={16} />
            Add Printer
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-4 bg-red-50 border border-red-200 text-red-700 p-3 rounded-lg text-sm">
          {error}
        </div>
      )}

      {/* Table */}
      <div className="bg-white rounded-xl border shadow-sm overflow-hidden">
        {loading && printers.length === 0 ? (
          <div className="p-12 text-center text-gray-400">Loading printers…</div>
        ) : printers.length === 0 ? (
          <div className="p-12 text-center">
            <PrinterIcon size={40} className="mx-auto text-gray-300 mb-3" />
            <p className="text-gray-500">No printers yet. Add the first one.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-gray-50 border-b text-xs uppercase tracking-wide text-gray-500">
                <tr>
                  <th className="px-5 py-3">Name</th>
                  <th className="px-5 py-3">PrintNode ID</th>
                  <th className="px-5 py-3">Assigned To</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {printers.map((p) => {
                  const assignments = selectedPrinters.filter(
                    (sp) => sp.value === p.printerId,
                  );
                  const isEditing = editId === p.id;
                  const isHighlighted = assignments.length > 0;
                  return (
                    <tr
                      key={p.id}
                      className={`hover:bg-gray-50 transition-colors ${
                        isHighlighted ? "bg-green-50/40" : ""
                      }`}
                    >
                      <td className="px-5 py-4">
                        {isEditing ? (
                          <input
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            className="w-full text-sm border border-gray-300 rounded px-2 py-1"
                          />
                        ) : (
                          <span className="font-medium text-gray-900">{p.name}</span>
                        )}
                      </td>
                      <td className="px-5 py-4">
                        {isEditing ? (
                          <input
                            value={editPrinterId}
                            onChange={(e) => setEditPrinterId(e.target.value)}
                            className="w-full text-sm border border-gray-300 rounded px-2 py-1 font-mono"
                          />
                        ) : (
                          <span className="font-mono text-gray-700">{p.printerId}</span>
                        )}
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex flex-col gap-2">
                          <div className="flex gap-1.5 flex-wrap">
                            {assignments.length === 0 ? (
                              <span className="text-xs text-gray-400 italic">
                                Not assigned
                              </span>
                            ) : (
                              assignments.map((a) => {
                                const label =
                                  SYSTEMS.find((s) => s.value === a.assignedTo)?.label ||
                                  a.assignedTo ||
                                  "?";
                                return (
                                  <span
                                    key={a.id}
                                    className="inline-flex items-center gap-1 bg-blue-100 text-blue-800 text-xs px-2 py-0.5 rounded-full"
                                  >
                                    {label}
                                    <button
                                      onClick={() =>
                                        a.assignedTo && handleUnassign(a.assignedTo)
                                      }
                                      title="Unassign"
                                      className="hover:text-blue-900"
                                    >
                                      <X size={12} />
                                    </button>
                                  </span>
                                );
                              })
                            )}
                          </div>
                          <select
                            value={assignChoice[p.id] || ""}
                            onChange={(e) => {
                              const val = e.target.value;
                              setAssignChoice((prev) => ({ ...prev, [p.id]: val }));
                              if (val) {
                                handleAssign(p.printerId, val).then(() =>
                                  setAssignChoice((prev) => ({ ...prev, [p.id]: "" })),
                                );
                              }
                            }}
                            className="w-fit text-xs border border-gray-300 rounded px-2 py-1 bg-white"
                          >
                            <option value="">+ Assign to system…</option>
                            {SYSTEMS.map((sys) => (
                              <option key={sys.value} value={sys.value}>
                                {sys.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      </td>
                      <td className="px-5 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          {isEditing ? (
                            <>
                              <button
                                onClick={cancelEdit}
                                className="px-3 py-1 border border-gray-300 rounded text-xs font-medium text-gray-700 hover:bg-gray-50"
                              >
                                Cancel
                              </button>
                              <button
                                onClick={saveEdit}
                                className="px-3 py-1 bg-indigo-600 text-white rounded text-xs font-medium hover:bg-indigo-700"
                              >
                                Save
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                onClick={() => startEdit(p)}
                                className="p-1.5 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded transition-colors"
                                title="Edit"
                              >
                                <Pencil size={15} />
                              </button>
                              <button
                                onClick={() => setDeleteId(p.id)}
                                className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded transition-colors"
                                title="Delete"
                              >
                                <Trash2 size={15} />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add modal */}
      {showAdd && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl p-6 max-w-md w-full">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold text-gray-900">Add Printer</h3>
              <button
                onClick={() => setShowAdd(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X size={20} />
              </button>
            </div>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Printer Name
                </label>
                <input
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. Office Printer"
                  className="w-full text-sm border border-gray-300 rounded-lg px-3 py-2"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  PrintNode Printer ID
                </label>
                <input
                  value={newPrinterId}
                  onChange={(e) => setNewPrinterId(e.target.value)}
                  placeholder="e.g. 74849151"
                  className="w-full text-sm border border-gray-300 rounded-lg px-3 py-2 font-mono"
                />
              </div>
              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => setShowAdd(false)}
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleCreate}
                  disabled={savingNew || !newName.trim() || !newPrinterId.trim()}
                  className="flex-1 bg-indigo-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 disabled:opacity-50"
                >
                  {savingNew ? "Saving…" : "Create"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete confirm */}
      {deleteId && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-xl p-6 max-w-sm w-full">
            <h3 className="text-lg font-bold text-gray-900 mb-2">Delete Printer</h3>
            <p className="text-gray-600 text-sm mb-5">
              Are you sure? Any system assigned to this printer will be unassigned.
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
                disabled={deleting}
                className="flex-1 bg-red-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-red-700 disabled:opacity-50"
              >
                {deleting ? "Deleting…" : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
