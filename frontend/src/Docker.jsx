import React, { useEffect, useState, useRef } from 'react';
import { Search, Play, Square, RotateCcw, Box, CheckCircle, XCircle, AlertTriangle, FileText, X, Pause, Download, Trash2, Copy, Check } from 'lucide-react';

const Docker = () => {
    const [containers, setContainers] = useState([]);
    const [search, setSearch] = useState('');
    const [actionStatus, setActionStatus] = useState(null);
    const [targetContainer, setTargetContainer] = useState(null);

    // Load Settings
    const getSettings = () => {
        const stored = localStorage.getItem('osa_settings');
        if (stored) return JSON.parse(stored);
        return {
            dockerLogTail: '100',
            dockerAutoScroll: true,
            dockerLiveStreamDefault: true,
            dockerConfirmRestart: true
        };
    };
    const [settings, setSettings] = useState(getSettings());

    useEffect(() => {
        const handleSettingsUpdate = () => setSettings(getSettings());
        window.addEventListener('osa_settings_updated', handleSettingsUpdate);
        return () => window.removeEventListener('osa_settings_updated', handleSettingsUpdate);
    }, []);

    // Logs Streaming State
    const [logsModal, setLogsModal] = useState({ isOpen: false, id: null, name: '' });
    const [logs, setLogs] = useState([]);
    const [isPaused, setIsPaused] = useState(false);
    const [autoScroll, setAutoScroll] = useState(true);
    const [isCopied, setIsCopied] = useState(false);
    const eventSourceRef = useRef(null);
    const logsEndRef = useRef(null);
    const scrollContainerRef = useRef(null);

    const fetchContainers = async () => {
        try {
            const res = await window.go.main.App.GetDockerContainers();
            setContainers(res || []);
        } catch (e) {
            console.error(e);
        }
    };

    useEffect(() => {
        fetchContainers();
        const int = setInterval(fetchContainers, 3000);
        return () => clearInterval(int);
    }, []);

    // Helper: Syntax Highlighting for Logs
    const formatLogLine = (line) => {
        if (line.includes('ERROR') || line.includes('FATAL') || line.includes('Exception:')) {
            return <span className="text-red-400">{line}</span>;
        }
        if (line.includes('WARN')) {
            return <span className="text-yellow-400">{line}</span>;
        }
        if (line.includes('INFO')) {
            return <span className="text-blue-300">{line}</span>;
        }
        if (line.includes('DEBUG')) {
            return <span className="text-gray-400">{line}</span>;
        }
        return line;
    };

    // Open Logs Modal & Start Streaming
    const openLogs = (id, name) => {
        setLogsModal({ isOpen: true, id, name });
        setLogs([]);
        setAutoScroll(settings.dockerAutoScroll);

        if (settings.dockerLiveStreamDefault) {
            setIsPaused(false);
            startStream(id);
        } else {
            setIsPaused(true);
        }
    };

    const startStream = (id) => {
        if (eventSourceRef.current) {
            eventSourceRef.current(); // Calls Wails un-subscriber
            eventSourceRef.current = null;
        }

        // Subscribe to wails event for this specific container ID
        window.runtime.EventsOn(`docker_log_${id}`, (data) => {
            setLogs(prev => {
                const newLogs = [...prev, data];
                if (newLogs.length > 1000) return newLogs.slice(newLogs.length - 1000);
                return newLogs;
            });
        });

        // Save the off-subscriber mapped to the event ref name so we can turn it off
        eventSourceRef.current = () => window.runtime.EventsOff(`docker_log_${id}`);

        // Trigger backend to start emitting events
        window.go.main.App.StartDockerLogStream(id, settings.dockerLogTail);
    };

    const closeLogs = () => {
        if (eventSourceRef.current) {
            eventSourceRef.current(); // Unsubscribe
            eventSourceRef.current = null;
        }
        setLogsModal({ isOpen: false, id: null, name: '' });
        setLogs([]);
    };

    const togglePause = () => {
        if (isPaused) {
            startStream(logsModal.id);
        } else {
            if (eventSourceRef.current) {
                eventSourceRef.current(); // Unsubscribe
                eventSourceRef.current = null;
            }
        }
        setIsPaused(!isPaused);
    };

    const clearLogs = () => setLogs([]);

    const copyLogs = () => {
        navigator.clipboard.writeText(logs.join('\n'));
        setIsCopied(true);
        setTimeout(() => setIsCopied(false), 2000);
    };

    const downloadLogs = () => {
        const text = logs.join('\n');
        const blob = new Blob([text], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${logsModal.name}_docker_logs.txt`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    // Auto-scroll effect
    useEffect(() => {
        if (autoScroll && logsEndRef.current) {
            logsEndRef.current.scrollIntoView({ behavior: 'smooth' });
        }
    }, [logs, autoScroll]);

    const handleScroll = () => {
        if (!scrollContainerRef.current) return;
        const { scrollTop, scrollHeight, clientHeight } = scrollContainerRef.current;
        const isAtBottom = scrollHeight - scrollTop - clientHeight < 50;
        setAutoScroll(isAtBottom);
    };

    const handleAction = async () => {
        if (!targetContainer) return;

        if (settings.dockerConfirmRestart) {
            if (!window.confirm(`Are you sure you want to ${targetContainer.action} container ${targetContainer.id.substring(0, 12)}?`)) {
                setTargetContainer(null);
                return;
            }
        }

        try {
            await window.go.main.App.ManageDockerContainer(targetContainer.action, targetContainer.id);
            setActionStatus({ type: 'success', msg: `Container ${targetContainer.name} ${targetContainer.action}ed successfully.` });
            fetchContainers();
        } catch (e) {
            setActionStatus({ type: 'error', msg: e || `Network error while attempting to ${targetContainer.action} container.` });
        }

        setTargetContainer(null);
        setTimeout(() => setActionStatus(null), 5000);
    };

    const confirmAction = (id, name, action) => setTargetContainer({ id, name, action });

    const filtered = containers.filter(c =>
        c.names.toLowerCase().includes(search.toLowerCase()) ||
        c.image.toLowerCase().includes(search.toLowerCase())
    );

    const getStateColor = (state) => {
        switch (state.toLowerCase()) {
            case 'running': return 'text-success bg-success/10 border-success/30';
            case 'exited': return 'text-text-off-white/50 bg-white/5 border-white/10';
            case 'paused': return 'text-warning bg-warning/10 border-warning/30';
            case 'restarting': return 'text-neon-blue bg-neon-blue/10 border-neon-blue/30';
            case 'dead': return 'text-danger bg-danger/10 border-danger/30';
            default: return 'text-text-off-white bg-white/5 border-white/10';
        }
    };

    const getStateDot = (state) => {
        switch (state.toLowerCase()) {
            case 'running': return 'bg-success shadow-[0_0_8px_rgba(76,255,108,0.6)]';
            case 'exited': return 'bg-text-off-white/30';
            case 'paused': return 'bg-warning shadow-[0_0_8px_rgba(255,184,76,0.6)]';
            case 'restarting': return 'bg-neon-blue animate-pulse';
            case 'dead': return 'bg-danger';
            default: return 'bg-white/50';
        }
    };

    return (
        <div className="h-full flex flex-col animate-in fade-in zoom-in-95 duration-500">
            <div className="flex justify-between items-end mb-6">
                <div>
                    <h2 className="text-3xl font-light tracking-wide mb-1 flex items-center gap-3">
                        Docker <span className="text-neon-blue font-bold">Containers</span>
                    </h2>
                    <p className="text-text-off-white/60 text-sm tracking-wide">Manage container lifecycle natively</p>
                </div>

                <div className="relative">
                    <Search className="w-5 h-5 absolute left-3 top-1/2 transform -translate-y-1/2 text-text-off-white/50" />
                    <input
                        type="text"
                        placeholder="Search containers..."
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                        className="pl-10 pr-4 py-2 h-10 rounded-xl bg-dark-card/50 border border-white/10 focus:border-neon-blue focus:ring-1 focus:ring-neon-blue outline-none transition-all placeholder-white/30 text-sm w-64 shadow-[inset_0_2px_4px_rgba(0,0,0,0.2)]"
                    />
                </div>
            </div>

            {actionStatus && (
                <div className={`mb-4 p-4 rounded-xl flex items-center gap-3 border backdrop-blur-md animate-in slide-in-from-top-4 ${actionStatus.type === 'success' ? 'bg-success/10 border-success/30 text-success' : 'bg-danger/10 border-danger/30 text-danger'}`}>
                    {actionStatus.type === 'success' ? <CheckCircle className="w-5 h-5" /> : <XCircle className="w-5 h-5" />}
                    <span className="text-sm font-medium">{actionStatus.msg}</span>
                </div>
            )}

            <div className="flex-1 glass-panel overflow-hidden flex flex-col">
                <div className="hidden md:grid grid-cols-12 gap-4 p-4 bg-white/5 border-b border-white/10 font-medium text-xs text-text-off-white/70 uppercase tracking-widest">
                    <div className="col-span-3">Name</div>
                    <div className="col-span-3">Image</div>
                    <div className="col-span-2">State</div>
                    <div className="col-span-2 text-center">Status</div>
                    <div className="col-span-2 text-right">Actions</div>
                </div>

                <div className="flex-1 overflow-y-auto p-2 space-y-2">
                    {filtered.length === 0 ? (
                        <div className="h-full flex flex-col items-center justify-center text-white/30 text-sm gap-4">
                            <Box className="w-12 h-12 opacity-50" />
                            <p>No Docker containers found</p>
                        </div>
                    ) : (
                        filtered.map((c) => (
                            <div key={c.id} className="flex flex-col md:grid md:grid-cols-12 gap-4 p-4 rounded-xl bg-dark-card/30 border border-white/5 items-start md:items-center hover:bg-white/5 transition-colors group relative">
                                <div className="col-span-3 font-medium flex items-center gap-3 w-full truncate">
                                    <div className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${getStateDot(c.state)}`}></div>
                                    <span className="truncate flex-1" title={c.names}>{c.names}</span>
                                </div>
                                <div className="col-span-3 text-sm opacity-70 font-mono w-full truncate" title={c.image}>
                                    <span className="md:hidden font-sans uppercase text-[10px] text-white/50 mr-2">Image:</span>
                                    {c.image}
                                </div>
                                <div className="col-span-2">
                                    <span className={`px-3 py-1 text-xs font-bold uppercase tracking-wider rounded-lg border inline-block ${getStateColor(c.state)}`}>
                                        {c.state}
                                    </span>
                                </div>
                                <div className="col-span-2 text-xs opacity-60 md:text-center w-full truncate" title={c.status}>
                                    <span className="md:hidden font-sans uppercase text-[10px] text-white/50 mr-2">Status:</span>
                                    {c.status}
                                </div>
                                <div className="col-span-2 flex justify-end gap-2 w-full mt-2 md:mt-0 pt-2 border-t border-white/5 md:border-0 md:pt-0">
                                    <button
                                        onClick={() => openLogs(c.id, c.names)}
                                        className="p-2 rounded-lg bg-white/10 text-white hover:bg-white/20 transition-colors shadow-sm"
                                        title="View Live Logs"
                                    >
                                        <FileText className="w-4 h-4" />
                                    </button>
                                    {(c.state === 'exited' || c.state === 'created' || c.state === 'dead') && (
                                        <button
                                            onClick={() => confirmAction(c.id, c.names, 'start')}
                                            className="p-2 rounded-lg bg-success/10 text-success hover:bg-success hover:text-white transition-colors shadow-sm"
                                            title="Start Container"
                                        >
                                            <Play className="w-4 h-4 fill-current" />
                                        </button>
                                    )}
                                    {c.state === 'running' && (
                                        <>
                                            <button
                                                onClick={() => confirmAction(c.id, c.names, 'restart')}
                                                className="p-2 rounded-lg bg-neon-blue/10 text-neon-blue hover:bg-neon-blue hover:text-dark-bg transition-colors shadow-sm"
                                                title="Restart Container"
                                            >
                                                <RotateCcw className="w-4 h-4" />
                                            </button>
                                            <button
                                                onClick={() => confirmAction(c.id, c.names, 'stop')}
                                                className="p-2 rounded-lg bg-danger/10 text-danger hover:bg-danger hover:text-white transition-colors shadow-sm"
                                                title="Stop Container"
                                            >
                                                <Square className="w-4 h-4 fill-current" />
                                            </button>
                                        </>
                                    )}
                                </div>
                            </div>
                        ))
                    )}
                </div>
            </div>

            {targetContainer && (
                <div className="fixed inset-0 bg-dark-bg/80 backdrop-blur-sm flex items-center justify-center z-50 animate-in fade-in duration-200">
                    <div className="bg-dark-card border border-white/10 p-8 rounded-2xl shadow-[0_0_40px_rgba(0,0,0,0.5)] max-w-sm w-full mx-4 py-8">
                        <div className="flex flex-col items-center text-center">
                            <div className={`w-16 h-16 rounded-full flex items-center justify-center mb-4 ${targetContainer.action === 'start' ? 'bg-success/20 text-success' :
                                targetContainer.action === 'stop' ? 'bg-danger/20 text-danger' :
                                    'bg-neon-blue/20 text-neon-blue'
                                }`}>
                                <AlertTriangle className="w-8 h-8 flex-shrink-0" />
                            </div>
                            <h3 className="text-xl font-bold mb-2 capitalize">{targetContainer.action} Container?</h3>
                            <p className="text-text-off-white/70 text-sm mb-6 leading-relaxed">
                                Are you sure you want to {targetContainer.action} <span className="text-white font-bold">"{targetContainer.name}"</span>?
                            </p>
                            <div className="flex gap-3 w-full">
                                <button
                                    onClick={() => setTargetContainer(null)}
                                    className="flex-1 px-4 py-3 rounded-xl border border-white/10 hover:bg-white/5 transition-colors font-medium text-sm text-text-off-white"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={handleAction}
                                    className={`flex-1 px-4 py-3 rounded-xl transition-colors font-bold text-sm text-white shadow-lg ${targetContainer.action === 'start' ? 'bg-success hover:bg-success/80' :
                                        targetContainer.action === 'stop' ? 'bg-danger hover:bg-danger/80' :
                                            'bg-neon-blue text-dark-bg hover:bg-neon-blue/80'
                                        }`}
                                >
                                    Confirm
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* Live Logs Streaming Modal */}
            {logsModal.isOpen && (
                <div className="fixed inset-0 bg-dark-bg/80 backdrop-blur-sm flex items-center justify-center z-50 animate-in fade-in duration-200">
                    <div className="bg-dark-card border border-white/10 rounded-2xl shadow-[0_0_40px_rgba(0,0,0,0.5)] w-[95%] md:w-[85vw] max-w-6xl h-[85vh] flex flex-col mx-4 overflow-hidden animate-in zoom-in-95 duration-200">
                        {/* Header & Controls Toolbar */}
                        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 p-4 border-b border-white/10 bg-black/40">
                            <div>
                                <h3 className="font-bold flex items-center gap-2 text-white">
                                    <FileText className="w-4 h-4 text-neon-blue" />
                                    {logsModal.name} <span className="text-white/40 font-normal text-sm ml-2">[{logsModal.id.substring(0, 12)}]</span>
                                </h3>
                                <div className="flex items-center gap-2 mt-1">
                                    <div className={`w-2 h-2 rounded-full ${isPaused ? 'bg-warning' : 'bg-success animate-pulse'}`}></div>
                                    <span className={`text-xs ${isPaused ? 'text-warning' : 'text-success'}`}>
                                        {isPaused ? 'Stream Paused' : 'Live Streaming'}
                                    </span>
                                </div>
                            </div>

                            <div className="flex items-center gap-2 flex-wrap">
                                <button
                                    onClick={togglePause}
                                    className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors border ${isPaused ? 'bg-success/10 text-success border-success/30 hover:bg-success/20' : 'bg-warning/10 text-warning border-warning/30 hover:bg-warning/20'}`}
                                >
                                    {isPaused ? <Play className="w-4 h-4 fill-current" /> : <Pause className="w-4 h-4 fill-current" />}
                                    {isPaused ? 'Resume' : 'Pause'}
                                </button>

                                <button onClick={clearLogs} className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors bg-white/5 border border-white/10 text-white/80 hover:bg-white/10 hover:text-white">
                                    <Trash2 className="w-4 h-4" /> Clear
                                </button>

                                <button onClick={copyLogs} className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors bg-white/5 border border-white/10 text-white/80 hover:bg-white/10 hover:text-white">
                                    {isCopied ? <Check className="w-4 h-4 text-success" /> : <Copy className="w-4 h-4" />}
                                    {isCopied ? 'Copied' : 'Copy'}
                                </button>

                                <button onClick={downloadLogs} className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors bg-white/5 border border-white/10 text-white/80 hover:bg-white/10 hover:text-white" title="Download Logs">
                                    <Download className="w-4 h-4" />
                                </button>

                                <div className="w-px h-6 bg-white/10 mx-1"></div>

                                <button onClick={closeLogs} className="p-1.5 hover:bg-danger/20 rounded-lg transition-colors text-white/50 hover:text-danger border border-transparent hover:border-danger/30">
                                    <X className="w-5 h-5" />
                                </button>
                            </div>
                        </div>

                        {/* Logs Viewport */}
                        <div
                            ref={scrollContainerRef}
                            onScroll={handleScroll}
                            className="flex-1 p-4 bg-[#0d1117] overflow-y-auto font-mono text-sm leading-relaxed whitespace-pre-wrap select-text shadow-inner relative"
                        >
                            {logs.length === 0 && !isPaused ? (
                                <div className="h-full flex flex-col items-center justify-center text-white/40">
                                    <RotateCcw className="w-8 h-8 animate-spin text-neon-blue opacity-50 mb-4" />
                                    <span>Waiting for log stream...</span>
                                </div>
                            ) : logs.length === 0 && isPaused ? (
                                <div className="h-full flex items-center justify-center text-white/40">
                                    Logs cleared. Stream partnered.
                                </div>
                            ) : (
                                logs.map((line, idx) => (
                                    <div key={idx} className="hover:bg-white/[0.02] px-2 py-0.5 rounded border-l-2 border-transparent hover:border-white/10 break-all">
                                        {formatLogLine(line)}
                                    </div>
                                ))
                            )}
                            <div ref={logsEndRef} />
                        </div>

                        {/* Bottom Status Bar */}
                        <div className="bg-black/40 border-t border-white/10 p-2 px-4 flex justify-between items-center text-xs text-white/50">
                            <span>Showing last {logs.length} lines</span>
                            <div className="flex items-center gap-4">
                                <label className="flex items-center gap-2 cursor-pointer hover:text-white transition-colors">
                                    <input
                                        type="checkbox"
                                        checked={autoScroll}
                                        onChange={(e) => setAutoScroll(e.target.checked)}
                                        className="rounded border-white/20 bg-black/50 text-neon-blue focus:ring-neon-blue/50 focus:ring-offset-0"
                                    />
                                    Auto-scroll
                                </label>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Docker;
