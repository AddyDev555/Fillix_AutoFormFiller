import React, { useState } from "react";
import { User, Lock, Mail, Check } from "lucide-react";

const API_BASE = import.meta.env.VITE_API_BASE || "http://192.168.1.3:5000";

export default function LoginSignup({ onAuthSuccess }) {
    const [tab, setTab] = useState("login");
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState("");

    // Login state
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");

    // Signup state
    const [name, setName] = useState("");
    const [signupEmail, setSignupEmail] = useState("");
    const [signupPassword, setSignupPassword] = useState("");

    async function callApi(path, payload) {
        const url = `${API_BASE}${path}`;
        try {
            const res = await fetch(url, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload),
            });
            const json = await res.json();
            return { ok: res.ok, status: res.status, body: json };
        } catch {
            return { ok: false, status: 0, body: { error: "Network error" } };
        }
    }

    const handleLogin = async (e) => {
        e.preventDefault();
        setMessage("");

        if (!email.trim() || !password) {
            setMessage("Please enter both email and password.");
            return;
        }

        setLoading(true);
        const result = await callApi('/api/login', { email, password });
        setLoading(false);

        if (!result.ok) {
            setMessage(result.body?.error || 'Login failed');
            return;
        }

        // success
        const { token, user } = result.body;
        try { localStorage.setItem('fillix_token', token); localStorage.setItem('fillix_user', JSON.stringify(user)); } catch { void 0; }
        setMessage('Login successful');
        if (typeof onAuthSuccess === 'function') onAuthSuccess();
    };

    const handleSignup = async (e) => {
        e.preventDefault();
        setMessage("");

        if (!name.trim() || !signupEmail.trim() || !signupPassword) {
            setMessage("Please fill all signup fields.");
            return;
        }

        if (signupPassword.length < 6) {
            setMessage("Password must be at least 6 characters.");
            return;
        }

        setLoading(true);
        const result = await callApi('/api/signup', { name, email: signupEmail, password: signupPassword });
        setLoading(false);

        if (!result.ok) {
            setMessage(result.body?.error || 'Signup failed');
            return;
        }

        const { token, user } = result.body;
        try { localStorage.setItem('fillix_token', token); localStorage.setItem('fillix_user', JSON.stringify(user)); } catch { void 0; }
        setMessage('Account created — signed in');
        setName("");
        setSignupEmail("");
        setSignupPassword("");
        if (typeof onAuthSuccess === 'function') onAuthSuccess();
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-slate-50 to-white p-4 sm:p-6">
            <div className="w-full max-w-lg sm:max-w-3xl bg-white rounded-2xl shadow-lg overflow-hidden grid grid-cols-1 md:grid-cols-2">
                {/* Branding / left */}
                <div className="hidden md:flex flex-col items-center justify-center gap-4 p-8 bg-indigo-600 text-white">
                    <img src="/logo.png" alt="Fillix" className="h-12 w-auto bg-white rounded-lg" onError={(e)=> e.currentTarget.style.display='none'} />
                    <h3 className="text-2xl font-semibold">Welcome to Fillix</h3>
                    <p className="text-sm opacity-90 text-indigo-100 max-w-xs text-center">
                        Smart form automation — save time, fill forms faster, and stay secure.
                    </p>
                    <div className="mt-2 text-indigo-200 text-sm flex items-center gap-2">
                        <Check className="w-4 h-4" />
                        Secure & lightweight
                    </div>
                </div>

                {/* Auth form */}
                <div className="p-4 sm:p-6 md:p-8">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-4 gap-3">
                        <div className="flex items-center gap-3">
                            <div className="bg-indigo-50 text-indigo-600 p-2 rounded-md">
                                <User className="w-5 h-5" />
                            </div>
                            <div>
                                <h2 className="text-lg font-semibold text-slate-800">Get started</h2>
                            </div>
                        </div>
                        <div className="flex items-center gap-1 bg-slate-100 rounded-full p-1 self-start sm:self-auto">
                            <button onClick={() => setTab('login')} className={`px-3 py-1 rounded-full text-sm ${tab === 'login' ? 'bg-white shadow' : 'text-slate-500'}`}>Login</button>
                            <button onClick={() => setTab('signup')} className={`px-3 py-1 rounded-full text-sm ${tab === 'signup' ? 'bg-white shadow' : 'text-slate-500'}`}>Sign up</button>
                        </div>
                    </div>

                    {message && (
                        <div className="mb-4 text-sm text-center text-rose-600">{message}</div>
                    )}

                    {tab === 'login' ? (
                        <form onSubmit={handleLogin} className="space-y-4">
                            <label className="block text-sm text-slate-600">
                                <span className="flex items-center gap-2">
                                    <Mail className="w-4 h-4 text-slate-400" /> Email
                                </span>
                                <input
                                    type="email"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    className="mt-2 block w-full bg-transparent rounded-md border border-slate-200 px-3 py-3 sm:py-2 focus:outline-none focus:ring-2 focus:ring-indigo-300"
                                />
                            </label>

                            <label className="block text-sm text-slate-600">
                                <span className="flex items-center gap-2">
                                    <Lock className="w-4 h-4 text-slate-400" /> Password
                                </span>
                                <input
                                    type="password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    className="mt-2 block bg-transparent w-full rounded-md border border-slate-200 px-3 py-3 sm:py-2 focus:outline-none focus:ring-2 focus:ring-indigo-300"
                                />
                            </label>

                            <div className="flex items-center justify-between bg-transparent">
                                <label className="text-sm text-slate-500 bg-transparent">
                                    <input type="checkbox" className="mr-2 bg-transparent" /> Remember me
                                </label>
                                <a className="text-sm text-indigo-600 hover:underline bg-transparent" href="#">Forgot?</a>
                            </div>

                            <button
                                type="submit"
                                className="w-full mt-2 bg-indigo-600 text-white py-3 rounded-md hover:bg-indigo-700 transition text-sm"
                                disabled={loading}
                            >
                                {loading ? 'Signing in...' : 'Sign in'}
                            </button>

                        </form>
                    ) : (
                        <form onSubmit={handleSignup} className="space-y-4">
                            <label className="block text-sm text-slate-600">
                                Name
                                <input
                                    type="text"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    className="mt-2 bg-transparent block w-full rounded-md border border-slate-200 px-3 py-3 sm:py-2 focus:outline-none focus:ring-2 focus:ring-indigo-300"
                                />
                            </label>

                            <label className="block text-sm text-slate-600">
                                Email
                                <input
                                    type="email"
                                    value={signupEmail}
                                    onChange={(e) => setSignupEmail(e.target.value)}
                                    className="mt-2 bg-transparent block w-full rounded-md border border-slate-200 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-300"
                                />
                            </label>

                            <label className="block text-sm text-slate-600">
                                Password
                                <input
                                    type="password"
                                    value={signupPassword}
                                    onChange={(e) => setSignupPassword(e.target.value)}
                                    className="mt-2 bg-transparent block w-full rounded-md border border-slate-200 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-300"
                                />
                            </label>

                            <button
                                type="submit"
                                className="w-full mt-2 bg-indigo-600 text-white py-3 rounded-md hover:bg-indigo-700 transition text-sm"
                                disabled={loading}
                            >
                                {loading ? 'Creating...' : 'Create account'}
                            </button>

                            <p className="text-sm text-slate-500 text-center">By creating an account you agree to our <a href="#" className="text-indigo-600">Terms</a>.</p>
                        </form>
                    )}
                </div>
            </div>
        </div>
    );
}
