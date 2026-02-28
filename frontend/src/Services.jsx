import React, { useEffect, useState, useRef } from 'react';
import { Box, Play, Square, Loader, Search, RefreshCw, Info, AlertTriangle, FileText, X, CheckCircle, XCircle, Power, ShieldAlert, RotateCcw } from 'lucide-react';

const Services = () => {
    const [services, setServices] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [search, setSearch] = useState('');
    // Load Settings
    const getSettings = () => {
        const stored = localStorage.getItem('osa_settings');
        if (stored) return JSON.parse(stored);
        return {
            servicesConfirmAction: true,
            servicesShowActiveOnly: false,
            servicesLiveLogs: true
        };
    };
    const [settings, setSettings] = useState(getSettings());

    const [filter, setFilter] = useState(settings.servicesShowActiveOnly ? 'Running' : 'All'); // All, Running, Failed, Inactive

    useEffect(() => {
        const handleSettingsUpdate = () => {
            const newSettings = getSettings();
            setSettings(newSettings);
            if (newSettings.servicesShowActiveOnly) {
                setFilter('Running');
            }
        };
        window.addEventListener('osa_settings_updated', handleSettingsUpdate);
        return () => window.removeEventListener('osa_settings_updated', handleSettingsUpdate);
    }, []);

    // Action/Sudo Modal State
    const [targetAction, setTargetAction] = useState(null); // { action, name }
    const [password, setPassword] = useState('');
    const [actionLoading, setActionLoading] = useState(false);
    const [actionStatus, setActionStatus] = useState(null);
    const passwordRef = useRef(null);

    // Logs Modal State
    const [logsModal, setLogsModal] = useState({ isOpen: false, name: '', logs: '', loading: false });

    const fetchServices = async () => {
        try {
            const res = await window.go.main.App.GetSystemdServices();
            setServices(res || []);
            setError(null);
        } catch (e) {
            console.error(e);
            setError("Failed to fetch system services.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchServices();
        const int = setInterval(fetchServices, 10000); // Poll every 10s
        return () => clearInterval(int);
    }, []);

    const viewLogs = async (name) => {
        if (!settings.servicesLiveLogs) {
            alert("Live system logs are disabled in Settings. Navigate to Settings > OS Services to enable.");
            return;
        }
        setLogsModal({ isOpen: true, name, logs: '', loading: true });
        try {
            const logs = await window.go.main.App.GetServiceLogs(name);
            setLogsModal({ isOpen: true, name, logs: logs || 'No logs found.', loading: false });
        } catch (e) {
            setLogsModal({ isOpen: true, name, logs: `Failed to fetch logs: ${e.message}`, loading: false });
        }
    };

    const confirmAction = (name, action) => {
        if (settings.servicesConfirmAction) {
            if (!window.confirm(`Attempt to ${action} service ${name}? This action affects base OS stability.`)) {
                return;
            }
        }
        setTargetAction({ name, action });
        setPassword('');
        setTimeout(() => passwordRef.current?.focus(), 100);
    };

    const handleAction = async () => {
        if (!targetAction || !password) return;
        setActionLoading(true);

        try {
            await window.go.main.App.ManageSystemdService(targetAction.action, targetAction.name, password);
            setActionStatus({ type: 'success', msg: `Service ${targetAction.name} ${targetAction.action}ed successfully.` });
            fetchServices(); // Refresh list to get new state
            setTargetAction(null);
        } catch (e) {
            setActionStatus({ type: 'error', msg: String(e) || `Failed to ${targetAction.action} service.` });
        }

        setActionLoading(false);
        setTimeout(() => setActionStatus(null), 7000);
    };

    const handleLogsClose = () => {
        setLogsModal({ isOpen: false, name: '', logs: '', loading: false });
    };

    // Filter Logic
    const filtered = services.filter(s => {
        const matchesSearch = s.name.toLowerCase().includes(search.toLowerCase()) || s.description.toLowerCase().includes(search.toLowerCase());

        if (!matchesSearch) return false;

        const isRunning = s.active_state === 'active' || s.sub_state === 'running';
        const isFailed = s.active_state === 'failed';

        switch (filter) {
            case 'Running': return isRunning;
            case 'Failed': return isFailed;
            case 'Inactive': return !isRunning && !isFailed;
            default: return true;
        }
    });

    const getStateColor = (active, sub) => {
        if (active === 'active' || sub === 'running') return 'text-success bg-success/10 border-success/30';
        if (active === 'failed' || sub === 'failed') return 'text-danger bg-danger/10 border-danger/30';
        return 'text-text-off-white/50 bg-white/5 border-white/10';
    };

    const getStateDot = (active, sub) => {
        if (active === 'active' || sub === 'running') return 'bg-success shadow-[0_0_8px_rgba(76,255,108,0.6)]';
        if (active === 'failed' || sub === 'failed') return 'bg-danger shadow-[0_0_8px_rgba(255,76,76,0.6)] animate-pulse';
        return 'bg-white/30';
    };

    return (
        <div className="h-full flex flex-col animate-in fade-in zoom-in-95 duration-500 relative">

            {/* Header */}
            <div className="flex flex-col lg:flex-row justify-between lg:items-end mb-6 gap-4">
                <div>
                    <h2 className="text-3xl font-light tracking-wide mb-1 flex items-center gap-3">
                        OS <span className="text-neon-blue font-bold">Services</span>
                    </h2>
                    <p className="text-text-off-white/60 text-sm tracking-wide">Systemd Service Manager</p>
                </div>

                <div className="flex items-center gap-4 flex-wrap">
                    <div className="flex p-1 bg-dark-card/50 rounded-xl border border-white/10">
                        {['All', 'Running', 'Failed', 'Inactive'].map(f => (
                            <button
                                key={f}
                                onClick={() => setFilter(f)}
                                className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-all ${filter === f ? 'bg-white/10 text-white shadow-sm' : 'text-white/40 hover:text-white/80'}`}
                            >
                                {f}
                            </button>
                        ))}
                    </div>

                    <div className="relative">
                        <Search className="w-5 h-5 absolute left-3 top-1/2 transform -translate-y-1/2 text-text-off-white/50" />
                        <input
                            type="text"
                            placeholder="Filter services..."
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                            className="pl-10 pr-4 py-2 h-10 rounded-xl bg-dark-card/50 border border-white/10 focus:border-neon-blue focus:ring-1 focus:ring-neon-blue outline-none transition-all placeholder-white/30 text-sm w-48 lg:w-64"
                        />
                    </div>
                </div>
            </div>

            {/* Info Banner */}
            <div className="mb-6 p-4 rounded-xl bg-neon-blue/10 border border-neon-blue/30 flex items-start gap-4">
                <Info className="w-5 h-5 text-neon-blue shrink-0 mt-0.5" />
                <div>
                    <h4 className="font-bold text-neon-blue mb-1">Systemd Manager vs. Docker</h4>
                    <p className="text-sm text-text-off-white/80 leading-relaxed">
                        This module manages host OS-level <strong>systemd services</strong> (e.g., cron, sshd, network components).
                        To manage containerized applications, navigate to the <strong className="text-white">Docker</strong> tab instead. Modifying critical OS services can impact system stability.
                    </p>
                </div>
            </div>

            {actionStatus && (
                <div className={`mb-6 p-4 rounded-xl flex items-start gap-3 border backdrop-blur-md animate-in slide-in-from-top-4 ${actionStatus.type === 'success' ? 'bg-success/10 border-success/30 text-success' : 'bg-danger/10 border-danger/30 text-danger'}`}>
                    {actionStatus.type === 'success' ? <CheckCircle className="w-5 h-5 shrink-0" /> : <XCircle className="w-5 h-5 shrink-0" />}
                    <span className="text-sm font-medium break-words pt-0.5">{actionStatus.msg}</span>
                    <button onClick={() => setActionStatus(null)} className="ml-auto text-current/50 hover:text-current">
                        <X className="w-4 h-4" />
                    </button>
                </div>
            )}

            {/* Table block */}
            <div className="flex-1 glass-panel overflow-hidden flex flex-col">
                <div className="hidden lg:grid grid-cols-12 gap-4 p-4 bg-white/5 border-b border-white/10 font-medium text-xs text-text-off-white/70 uppercase tracking-widest sticky top-0">
                    <div className="col-span-3">Unit Name</div>
                    <div className="col-span-4">Description</div>
                    <div className="col-span-2 text-center">State</div>
                    <div className="col-span-3 text-right">Actions</div>
                </div>

                <div className="flex-1 overflow-y-auto p-2 space-y-2">
                    {loading ? (
                        <div className="h-full flex flex-col items-center justify-center text-white/30 text-sm gap-4">
                            <RefreshCw className="w-8 h-8 animate-spin opacity-50" />
                            <p>Querying systemctl...</p>
                        </div>
                    ) : error ? (
                        <div className="h-full flex flex-col items-center justify-center text-danger/60 gap-4">
                            <AlertTriangle className="w-10 h-10" />
                            <p>{error}</p>
                        </div>
                    ) : filtered.length === 0 ? (
                        <div className="h-full flex flex-col items-center justify-center text-white/30 text-sm gap-4">
                            <Power className="w-12 h-12 opacity-30" />
                            <p>No matching services found.</p>
                        </div>
                    ) : (
                        filtered.map((s, idx) => (
                            <div key={idx} className="flex flex-col lg:grid lg:grid-cols-12 gap-4 p-4 rounded-xl bg-dark-card/30 border border-white/5 items-start lg:items-center hover:bg-white/5 transition-colors group relative">

                                <div className="col-span-3 font-medium flex items-center gap-3 w-full truncate">
                                    <div className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${getStateDot(s.active_state, s.sub_state)}`}></div>
                                    <span className="truncate flex-1 text-white hover:text-neon-blue transition-colors cursor-help" title={s.name}>
                                        {s.name}
                                    </span>
                                </div>

                                <div className="col-span-4 text-sm opacity-70 w-full truncate" title={s.description}>
                                    <span className="lg:hidden font-sans uppercase text-[10px] text-white/50 mr-2">Desc:</span>
                                    {s.description || '-'}
                                </div>

                                <div className="col-span-2 lg:text-center shrink-0 w-full">
                                    <span className="lg:hidden font-sans uppercase text-[10px] text-white/50 mr-2">Status:</span>
                                    <span className={`px-2 py-1 text-[10px] font-bold uppercase tracking-widest rounded border inline-block ${getStateColor(s.active_state, s.sub_state)}`}>
                                        {s.active_state} • {s.sub_state}
                                    </span>
                                </div>

                                <div className="col-span-3 flex justify-end gap-2 w-full mt-2 lg:mt-0 pt-2 border-t border-white/5 lg:border-0 lg:pt-0">
                                    <button
                                        onClick={() => viewLogs(s.name)}
                                        className="p-2 rounded-lg bg-white/5 border border-white/10 text-white/80 hover:bg-white/20 hover:text-white transition-colors"
                                        title="View Service Logs (journalctl)"
                                    >
                                        <FileText className="w-4 h-4" />
                                    </button>

                                    {(s.active_state === 'active' || s.sub_state === 'running') ? (
                                        <>
                                            <button
                                                onClick={() => confirmAction(s.name, 'restart')}
                                                className="p-2 rounded-lg bg-neon-blue/10 border border-neon-blue/30 text-neon-blue hover:bg-neon-blue hover:text-dark-bg transition-colors"
                                                title="Restart Service"
                                            >
                                                <RefreshCw className="w-4 h-4" />
                                            </button>
                                            <button
                                                onClick={() => confirmAction(s.name, 'stop')}
                                                className="p-2 rounded-lg bg-danger/10 border border-danger/30 text-danger hover:bg-danger hover:text-white transition-colors"
                                                title="Stop Service"
                                            >
                                                <Square className="w-4 h-4 fill-current" />
                                            </button>
                                        </>
                                    ) : (
                                        <button
                                            onClick={() => confirmAction(s.name, 'start')}
                                            className="p-2 rounded-lg bg-success/10 border border-success/30 text-success hover:bg-success hover:text-dark-bg transition-colors"
                                            title="Start Service"
                                        >
                                            <Play className="w-4 h-4 fill-current" />
                                        </button>
                                    )}
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </div>

            {/* Sudo Authentication Modal */}
            {targetAction && (
                <div className="fixed inset-0 bg-dark-bg/80 backdrop-blur-sm flex items-center justify-center z-50 animate-in fade-in duration-200">
                    <div className="bg-dark-card border border-white/10 p-8 rounded-2xl shadow-[0_0_40px_rgba(0,0,0,0.5)] max-w-sm w-full mx-4 shadow-neon-blue/5">
                        <div className="flex flex-col items-center">
                            <div className="w-16 h-16 bg-warning/20 text-warning rounded-full flex items-center justify-center mb-4">
                                <ShieldAlert className="w-8 h-8" />
                            </div>
                            <h3 className="text-xl font-bold mb-2 text-center capitalize">{targetAction.action} Service</h3>
                            <p className="text-text-off-white/70 text-sm mb-6 text-center leading-relaxed">
                                You are about to <strong className="text-white">{targetAction.action}</strong> the <strong className="text-white">{targetAction.name}</strong> service. This requires elevated privileges.
                            </p>

                            <form onSubmit={(e) => { e.preventDefault(); handleAction(); }} className="w-full">
                                <div className="mb-6">
                                    <label className="block text-xs uppercase tracking-widest text-text-off-white/50 mb-2 font-bold">Sudo Password</label>
                                    <input
                                        ref={passwordRef}
                                        type="password"
                                        autoFocus
                                        value={password}
                                        onChange={e => setPassword(e.target.value)}
                                        placeholder="Enter password..."
                                        disabled={actionLoading}
                                        className="w-full px-4 py-3 rounded-xl bg-dark-bg border border-white/10 focus:border-neon-blue focus:ring-1 focus:ring-neon-blue outline-none transition-all placeholder-white/20"
                                    />
                                    {actionStatus && actionStatus.type === 'error' && (
                                        <p className="text-danger text-xs mt-2">{actionStatus.msg}</p>
                                    )}
                                </div>

                                <div className="flex gap-3 w-full">
                                    <button
                                        type="button"
                                        onClick={() => setTargetAction(null)}
                                        disabled={actionLoading}
                                        className="flex-1 px-4 py-3 rounded-xl border border-white/10 hover:bg-white/5 transition-colors font-medium text-sm text-text-off-white disabled:opacity-50"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        type="submit"
                                        disabled={!password || actionLoading}
                                        className="flex-1 px-4 py-3 rounded-xl bg-neon-blue text-dark-bg hover:bg-neon-blue/90 transition-all font-bold text-sm shadow-[0_0_15px_rgba(0,240,255,0.3)] hover:shadow-[0_0_25px_rgba(0,240,255,0.5)] disabled:opacity-50 disabled:shadow-none flex items-center justify-center"
                                    >
                                        {actionLoading ? <RefreshCw className="w-5 h-5 animate-spin" /> : 'Confirm'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </div>
            )}

            {/* Logs Viewer Modal */}
            {logsModal.isOpen && (
                <div className="fixed inset-0 bg-dark-bg/80 backdrop-blur-sm flex items-center justify-center z-50 animate-in fade-in duration-200">
                    <div className="bg-dark-card border border-white/10 rounded-2xl shadow-[0_0_40px_rgba(0,0,0,0.5)] w-[95%] md:w-[85vw] max-w-5xl h-[80vh] flex flex-col mx-4 overflow-hidden animate-in zoom-in-95 duration-200">
                        <div className="flex justify-between items-center p-4 border-b border-white/10 bg-black/40">
                            <div>
                                <h3 className="font-bold flex items-center gap-2">
                                    <FileText className="w-4 h-4 text-neon-blue" />
                                    journalctl: {logsModal.name}
                                </h3>
                                <p className="text-xs text-white/40 mt-1 pl-6">Last 100 log entries block</p>
                            </div>
                            <button onClick={handleLogsClose} className="p-2 hover:bg-white/10 rounded-full transition-colors text-white/50 hover:text-white">
                                <X className="w-5 h-5" />
                            </button>
                        </div>
                        <div className="flex-1 p-4 bg-[#0d1117] overflow-y-auto font-mono text-xs text-white/80 whitespace-pre-wrap select-text leading-relaxed">
                            {logsModal.loading ? (
                                <div className="h-full flex items-center justify-center">
                                    <RefreshCw className="w-6 h-6 animate-spin text-neon-blue opacity-50" />
                                    <span className="ml-3 opacity-50">Fetching journal logs...</span>
                                </div>
                            ) : (
                                logsModal.logs
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Services;
