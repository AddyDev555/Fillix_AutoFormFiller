import React, { useState, useEffect } from "react";
import { Settings, PlusCircle, Trash2, Edit2, Save, X, ChevronDown, ChevronRight, Power } from "lucide-react";

const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:5000";

export default function AutomationInputSection() {
    const [fields, setFields] = useState([]);

    const [newField, setNewField] = useState({ label: "", value: "", category: "" });
    const [editIndex, setEditIndex] = useState(null);
    const [editValue, setEditValue] = useState("");
    const [expandedCategories, setExpandedCategories] = useState(new Set(["User Info"]));

    const categories = {
        "User Info": [
            "First Name",
            "Last Name",
            "Full Name",
            "Email",
            "Phone Number",
            "Username",
        ],
        "Billing Info": [
            "Address",
            "Country",
            "City",
            "Postal Code",
            "Billing Address",
        ],
        "Secure Info": [
            "Password",
            "Security Question",
            "PIN",
        ],
    };

    const getFieldCategory = (label) => {
        return Object.entries(categories).find(([, options]) =>
            options.includes(label)
        )?.[0] || "User Info";
    };

    // helper to get auth headers
    const authHeaders = () => {
        try {
            const t = localStorage.getItem('fillix_token');
            return t ? { Authorization: `Bearer ${t}` } : {};
        } catch { return {}; }
    };

    useEffect(() => {
        (async () => {
            try {
                const res = await fetch(`${API_BASE}/api/fields`, { headers: { ...authHeaders() } });
                if (!res.ok) return; // silently ignore for now
                const json = await res.json();
                setFields(json.fields || []);
            } catch { /* ignore */ }
        })();
    }, []);

    const addField = async () => {
        if (!newField.label.trim() || !newField.value.trim())
            return alert("Please select a field and enter a value!");

        if (fields.some(f => f.label.toLowerCase() === newField.label.toLowerCase()))
            return alert("This field already exists!");

        const category = getFieldCategory(newField.label);
        try {
            const res = await fetch(`${API_BASE}/api/fields`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json', ...authHeaders() },
                body: JSON.stringify({ label: newField.label, value: newField.value, category })
            });
            if (!res.ok) {
                const j = await res.json().catch(() => ({}));
                return alert(j.error || 'Failed to add field');
            }
            const j = await res.json();
            setFields(prev => [...prev, j.field]);
            setNewField({ label: "", value: "", category: "" });
        } catch { alert('Network error'); }
    };

    const removeField = async (index) => {
        const f = fields[index];
        if (!f) return;
        try {
            const res = await fetch(`${API_BASE}/api/fields/${f.id}`, { method: 'DELETE', headers: { ...authHeaders() } });
            if (!res.ok) return alert('Failed to delete');
            setFields(fields.filter((_, i) => i !== index));
        } catch { alert('Network error'); }
    };

    const startEdit = (index, value) => {
        setEditIndex(index);
        setEditValue(value);
    };

    const saveEdit = async (index) => {
        const f = fields[index];
        if (!f) return;
        try {
            const res = await fetch(`${API_BASE}/api/fields/${f.id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json', ...authHeaders() },
                body: JSON.stringify({ value: editValue })
            });
            if (!res.ok) return alert('Failed to save');
            const j = await res.json();
            setFields(prev => prev.map(p => p.id === j.field.id ? j.field : p));
            setEditIndex(null);
            setEditValue("");
        } catch { alert('Network error'); }
    };

    const cancelEdit = () => {
        setEditIndex(null);
        setEditValue("");
    };

    return (
        <div className="max-w-xl h-[60%] mt-4 ml-4 p-5 bg-white rounded-2xl shadow-md">
            <div className="flex flex-col h-full">
                <div className="flex items-center justify-center gap-2 mb-0">
                    <Settings className="w-5 h-5 text-indigo-600 animate-spin-slow" />
                    <h2 className="text-lg font-semibold text-gray-800">
                        Autofill Form Details
                    </h2>
                </div>

                <p className="text-gray-500 text-sm text-center mb-4">
                    View, add, or edit your autofill information below.
                </p>

                <div className="flex-1 overflow-hidden flex flex-col">
                    <div className="flex-1 overflow-y-auto space-y-3 mb-6">
                        {Object.keys(categories).map(category => {
                            const categoryFields = fields.filter(field =>
                                getFieldCategory(field.label) === category
                            );

                            if (categoryFields.length === 0) return null;

                            return (
                                <div key={category} className="border border-gray-200 rounded-lg overflow-hidden">
                                    <button
                                        onClick={() => setExpandedCategories(prev => {
                                            const newSet = new Set(prev);
                                            if (newSet.has(category)) {
                                                newSet.delete(category);
                                            } else {
                                                newSet.add(category);
                                            }
                                            return newSet;
                                        })}
                                        className="w-full flex items-center bg-indigo-50 justify-between p-3 transition-colors"
                                    >
                                        <span className="font-medium text-gray-700">{category}</span>
                                        {expandedCategories.has(category) ?
                                            <ChevronDown className="w-4 h-4" /> :
                                            <ChevronRight className="w-4 h-4" />
                                        }
                                    </button>

                                    {expandedCategories.has(category) && (
                                        <div className="divide-y divide-gray-100">
                                            {categoryFields.map((field, idx) => (
                                                <div
                                                    key={`${category}-${idx}`}
                                                    className="py-2 px-4 hover:bg-gray-50"
                                                >
                                                    <div className="flex justify-between items-center w-full">
                                                        <div>
                                                            <span className="text-sm font-medium text-gray-600">
                                                                {field.label}:
                                                            </span>{" "}
                                                            {editIndex === fields.indexOf(field) ? (
                                                                <input
                                                                    type="text"
                                                                    value={editValue}
                                                                    onChange={(e) => setEditValue(e.target.value)}
                                                                    className="ml-2 bg-transparent text-sm border border-gray-300 rounded-md px-2 py-1 focus:border-indigo-500 outline-none"
                                                                />
                                                            ) : (
                                                                <span className="text-sm text-gray-700 ml-1">
                                                                    {field.value}
                                                                </span>
                                                            )}
                                                        </div>

                                                        <div className="flex items-center gap-2">
                                                            {editIndex === fields.indexOf(field) ? (
                                                                <>
                                                                    <button
                                                                        onClick={() => saveEdit(fields.indexOf(field))}
                                                                        className="p-1 text-green-600 bg-transparent hover:text-green-700"
                                                                        title="Save"
                                                                    >
                                                                        <Save className="w-4 h-4" />
                                                                    </button>
                                                                    <button
                                                                        onClick={cancelEdit}
                                                                        className="p-1 bg-transparent text-gray-500 hover:text-gray-700"
                                                                        title="Cancel"
                                                                    >
                                                                        <X className="w-4 h-4" />
                                                                    </button>
                                                                </>
                                                            ) : (
                                                                <>
                                                                    <button
                                                                        onClick={() => startEdit(fields.indexOf(field), field.value)}
                                                                        className="p-1 bg-transparent text-indigo-600 hover:text-indigo-700"
                                                                        title="Edit"
                                                                    >
                                                                        <Edit2 className="w-4 h-4" />
                                                                    </button>
                                                                    <button
                                                                        onClick={() => removeField(fields.indexOf(field))}
                                                                        className="p-1 bg-transparent text-red-600 hover:text-red-700"
                                                                        title="Remove"
                                                                    >
                                                                        <Trash2 className="w-4 h-4" />
                                                                    </button>
                                                                </>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </div>

                    <div className="flex flex-col sm:flex-row gap-2 mb-4">
                        <select
                            value={newField.label}
                            onChange={(e) => {
                                const label = e.target.value;
                                const category = getFieldCategory(label);
                                setNewField({ ...newField, label, category });
                            }}
                            className="flex-1 bg-transparent text-sm border border-gray-300 rounded-lg p-2 text-gray-700 focus:outline-none focus:border-indigo-500"
                        >
                            <option value="">Select Field Label</option>
                            {Object.entries(categories).map(([category, options]) => (
                                <optgroup key={category} label={category}>
                                    {options.map(option => (
                                        <option key={`${category}-${option}`} value={option}>
                                            {option}
                                        </option>
                                    ))}
                                </optgroup>
                            ))}
                        </select>

                        <input
                            type="text"
                            placeholder="Field Value"
                            value={newField.value}
                            onChange={(e) => setNewField({ ...newField, value: e.target.value })}
                            className="flex-1 bg-transparent text-sm border border-gray-300 rounded-lg p-2 text-gray-700 focus:outline-none focus:border-indigo-500"
                        />
                        <button
                            onClick={addField}
                            className="flex items-center text-sm justify-center gap-2 bg-indigo-600 text-white px-3 py-2 rounded-lg hover:bg-indigo-700 transition-all"
                        >
                            <PlusCircle className="w-4 h-4" />
                            Add
                        </button>
                    </div>

                    <p className="text-center text-sm text-gray-500 mt-2">
                        {fields.length} fields configured for autofill
                    </p>
                </div>
            </div>
        </div>
    );
}
