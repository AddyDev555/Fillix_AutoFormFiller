import React, { useEffect, useState } from "react";

export default function ProfileInfo() {
    const [inputs, setInputs] = useState([]);
    const [matchedFields, setMatchedFields] = useState([]);
    const [loading, setLoading] = useState(false);
    const [toast, setToast] = useState("");

    // Show toast for 2.5 seconds
    const showToast = (msg) => {
        setToast(msg);
        setTimeout(() => setToast(""), 2500);
    };

    useEffect(() => {
        if (!chrome?.runtime?.sendMessage) return;

        chrome.runtime.sendMessage({ type: "GET_INPUTS" }, (response) => {
            if (response) setInputs(response);
        });

        const listener = (message) => {
            if (message.type === "UPDATE_INPUTS") setInputs(message.data);
        };

        chrome.runtime.onMessage.addListener(listener);
        return () => chrome.runtime.onMessage.removeListener(listener);
    }, []);

    useEffect(() => {
        if (inputs.length === 0) return;

        const sendInputsToBackend = async () => {
            try {
                setLoading(true);
                const storedUser = localStorage.getItem("fillix_user");
                if (!storedUser) {
                    showToast("⚠️ No user found");
                    setLoading(false);
                    return;
                }

                const { id } = JSON.parse(storedUser);

                const res = await fetch("http://127.0.0.1:5000/api/process_inputs", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ inputs, user_id: id }),
                });

                const text = await res.text();
                const data = JSON.parse(text);

                setMatchedFields(data.matched_fields || []);

                if (data.matched_fields?.length > 0) {
                    showToast(`✅ Autofill ready: ${data.matched_fields.length} fields`);
                } else {
                    showToast("⚠️ No matching fields found");
                }
            } catch (err) {
                showToast("❌ Error contacting backend");
            }
            setLoading(false);
        };

        sendInputsToBackend();
    }, [inputs]);

    useEffect(() => {
        if (matchedFields.length === 0) return;
        chrome.runtime.sendMessage({ type: "AUTOFILL_FIELDS", data: matchedFields });
        showToast("✨ Autofill Completed");
    }, [matchedFields]);


    return (
        <div style={{
            padding: "14px",
            fontFamily: "Inter, sans-serif",
            backgroundColor: "white",
            minWidth: "320px",
            marginTop: "20px",
            position: "relative"
        }}>
            <h2 style={{ fontSize: "15px", marginBottom: "12px", color: "#111", fontWeight: 600 }}>
                ⚡ Auto Form Filler
            </h2>

            <div style={{ display: "flex", flexWrap: "wrap", gap: "12px" }}>

                {/* Inputs */}
                <div style={boxStyle}>
                    <strong style={{ fontSize: "12px" }}>🧾 Detected Inputs ({inputs.length})</strong>
                    <ListBox items={inputs} />
                </div>

                {/* Matches */}
                <div style={boxStyle}>
                    <strong style={{ fontSize: "12px" }}>✅ Matched ({matchedFields.length})</strong>
                    {loading ? (
                        <Loader />
                    ) : (
                        <ListBox items={matchedFields.map(f => `${f.input}: ${f.value}`)} />
                    )}
                </div>
            </div>

            {/* Toast Notification */}
            {toast && (
                <div style={toastStyle}>
                    {toast}
                </div>
            )}
        </div>
    );
}


// ✅ Reusable small components
const boxStyle = {
    flex: "1",
    minWidth: "140px",
    background: "white",
    borderRadius: "8px",
    padding: "10px",
    boxShadow: "0 0 6px rgba(0,0,0,0.08)",
};

const toastStyle = {
    position: "fixed",
    top: "12px",
    left: "50%",
    transform: "translateX(-50%)",
    background: "rgba(0, 200, 0, 0.25)",
    color: "#000",
    padding: "10px 14px",
    borderRadius: "8px",
    fontSize: "13px",
    border: "1px solid rgba(0,150,0,0.3)",
    zIndex: 9999,
    backdropFilter: "blur(5px)",
    fontWeight: 500
};

const Loader = () => (
    <div style={{ textAlign: "center", paddingTop: "10px" }}>
        <div className="loader" style={{
            width: "20px",
            height: "20px",
            border: "3px solid #ddd",
            borderTopColor: "#333",
            borderRadius: "50%",
            animation: "spin .8s linear infinite",
            margin: "auto"
        }} />
        <style>
            {`@keyframes spin { from{transform:rotate(0)} to{transform:rotate(360deg)} }`}
        </style>
    </div>
);

const ListBox = ({ items }) => (
    <ul style={{
        marginTop: "6px",
        maxHeight: "120px",
        overflowY: "auto",
        fontSize: "12px",
        paddingLeft: "16px",
        lineHeight: "1.3"
    }}>
        {items.map((item, i) => <li key={i}>{item}</li>)}
    </ul>
);
