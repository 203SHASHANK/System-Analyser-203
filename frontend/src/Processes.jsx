import React, { useEffect, useState, useMemo } from 'react';
import { Search, AlertTriangle, ShieldAlert, CheckCircle, XCircle, ChevronDown, ChevronRight, Layers, Activity, Cpu, Database, Network, Clock, Play, Square, X, RefreshCw } from 'lucide-react';
import { LineChart, Line, ResponsiveContainer } from 'recharts';

const SignalModal = ({ target, action, onClose, onConfirm }) => {
    if (!target) return null;

    const actionDetails = {
        stop: { title: "Graceful Stop (SIGTERM)", color: "text-warning", bg: "bg-warning", shadow: "shadow-warning", icon: Square },
        kill: { title: "Force Kill (SIGKILL)", color: "text-danger", bg: "bg-danger", shadow: "shadow-danger", icon: X },
        renice: { title: "Raise Priority (nice -10)", color: "text-neon-blue", bg: "bg-neon-blue", shadow: "shadow-neon-blue", icon: Play }
    };
    const details = actionDetails[action] || actionDetails.kill;
    const Icon = details.icon;

    return (
        <div className="fixed inset-0 bg-dark-bg/80 backdrop-blur-sm flex items-center justify-center z-50 animate-in fade-in duration-200">
            <div className={`bg-dark-card border border-${details.bg}/30 p-8 rounded-2xl shadow-[0_0_40px_rgba(var(--${details.bg}),0.15)] max-w-sm w-full mx-4 animate-in zoom-in-95 duration-200`}>
                <div className="flex flex-col items-center text-center">
                    <div className={`w-16 h-16 rounded-full ${details.bg}/10 flex items-center justify-center mb-4`}>
                        <Icon className={`w-8 h-8 ${details.color} flex-shrink-0`} />
                    </div>
                    <h3 className="text-xl font-bold mb-2">{details.title}</h3>
                    <p className="text-text-off-white/70 text-sm mb-6 leading-relaxed">
                        Execute this action on <span className="text-white font-bold break-all">"{target.name}"</span> (PID: {target.pid})?
                        {target.is_system && <span className="block mt-2 text-warning font-bold"><ShieldAlert className="inline w-4 h-4 mr-1" /> Protected system process. Action may be denied.</span>}
                    </p>
                    <div className="flex gap-3 w-full">
                        <button onClick={onClose} className="flex-1 px-4 py-3 rounded-xl border border-white/10 hover:bg-white/5 transition-colors font-medium text-sm text-text-off-white">Cancel</button>
                        <button onClick={() => onConfirm(target.pid, action)} className={`flex-1 px-4 py-3 rounded-xl ${details.bg} hover:opacity-80 transition-colors font-bold text-sm text-white shadow-[0_4px_14px_0_rgba(var(--${details.bg}),0.39)]`}>Confirm Action</button>
                    </div>
                </div>
            </div>
        </div>
    );
};

const SudoModal = ({ target, action, onClose, onConfirm }) => {
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');

    if (!target) return null;

    return (
        <div className="fixed inset-0 bg-dark-bg/80 backdrop-blur-sm flex items-center justify-center z-50 animate-in fade-in duration-200">
            <div className="bg-dark-card border border-warning/30 p-8 rounded-2xl shadow-[0_0_40px_rgba(var(--warning),0.15)] max-w-sm w-full mx-4 animate-in zoom-in-95 duration-200">
                <div className="flex flex-col items-center text-center">
                    <div className="w-16 h-16 rounded-full bg-warning/10 flex items-center justify-center mb-4">
                        <ShieldAlert className="w-8 h-8 text-warning flex-shrink-0" />
                    </div>
                    <h3 className="text-xl font-bold mb-2">Elevated Privileges Required</h3>
                    <p className="text-text-off-white/70 text-sm mb-6 leading-relaxed">
                        Changing priority for <span className="text-white font-bold break-all">"{target.name}"</span> requires elevated privileges.
                    </p>

                    <input
                        type="password"
                        value={password}
                        onChange={e => setPassword(e.target.value)}
                        autoFocus
                        placeholder="sudo password"
                        className="w-full bg-dark-bg border border-white/10 rounded-xl px-4 py-3 mb-4 focus:border-warning outline-none transition-colors"
                        onKeyDown={e => { if (e.key === 'Enter' && password) onConfirm(target.pid, action, password, setError); }}
                    />

                    {error && <div className="text-danger text-xs mb-4 w-full text-center">{error}</div>}

                    <div className="flex gap-3 w-full">
                        <button onClick={onClose} className="flex-1 px-4 py-3 rounded-xl border border-white/10 hover:bg-white/5 transition-colors font-medium text-sm text-text-off-white">Cancel</button>
                        <button disabled={!password} onClick={() => onConfirm(target.pid, action, password, setError)} className="flex-1 px-4 py-3 rounded-xl bg-warning hover:opacity-80 transition-colors font-bold text-sm text-dark-bg shadow-[0_4px_14px_0_rgba(var(--warning),0.39)] disabled:opacity-50">Confirm</button>
                    </div>
                </div>
            </div>
        </div>
    );
};

const Processes = () => {
    const [processes, setProcesses] = useState([]);
    const [search, setSearch] = useState('');
    const [sortBy, setSortBy] = useState('cpu');
    const [viewMode, setViewMode] = useState('list'); // 'grouped', 'list', 'tree'
    const [expandedNodes, setExpandedNodes] = useState({});
    const [actionTarget, setActionTarget] = useState({ target: null, type: null });
    const [actionStatus, setActionStatus] = useState(null);
    const [sudoPrompt, setSudoPrompt] = useState(null);
    const [rowErrors, setRowErrors] = useState({});
    const [selectedRow, setSelectedRow] = useState(null);
    const [onlyRisky, setOnlyRisky] = useState(false);

    // Load Settings
    const getSettings = () => {
        const stored = localStorage.getItem('osa_settings');
        if (stored) return JSON.parse(stored);
        return {
            secureMode: false
        };
    };
    const [settings, setSettings] = useState(getSettings());

    useEffect(() => {
        const handleSettingsUpdate = () => setSettings(getSettings());
        window.addEventListener('osa_settings_updated', handleSettingsUpdate);
        return () => window.removeEventListener('osa_settings_updated', handleSettingsUpdate);
    }, []);

    // Intelligence stats (calculated mostly from List view if possible, otherwise approximated from tree/grouped roots)
    const [stats, setStats] = useState({ total: 0, zombies: 0, highCpu: 0, leaking: 0 });

    const fetchProcesses = async () => {
        try {
            let data = [];
            if (viewMode === 'grouped') {
                data = await window.go.main.App.GetGroupedProcesses();
            } else if (viewMode === 'tree') {
                data = await window.go.main.App.GetProcessTree();
            } else {
                data = await window.go.main.App.GetTopProcesses();
            }
            if (!data) data = [];
            setProcesses(data);

            // Calculate Intel purely for UI flair (approx for tree/grouped if they only return partial flat lists)
            let total = 0, zom = 0, hc = 0, lk = 0;
            const measure = (p) => {
                total++;
                if (p.is_zombie) zom++;
                if (p.cpu_percent > 50) hc++;
                if (p.memory_trend === 'up') lk++;
            };
            if (viewMode === 'list') {
                data.forEach(measure);
            } else if (viewMode === 'grouped') {
                data.forEach(g => { total += g.count; if (g.cpu_percent > 50) hc++; });
            } else if (viewMode === 'tree') {
                const traverse = (nodes) => {
                    nodes.forEach(n => { measure(n); if (n.children) traverse(n.children); });
                };
                traverse(data);
            }
            setStats({ total, zombies: zom, highCpu: hc, leaking: lk });
        } catch (e) {
            console.error(e);
        }
    };

    useEffect(() => {
        fetchProcesses();
        const int = setInterval(fetchProcesses, 3000);
        return () => clearInterval(int);
    }, [viewMode]);

    const handleAction = async (pid, actionType, password = null, setError = null) => {
        try {
            if (actionType === 'renice') {
                await window.go.main.App.ReniceProcess(pid, -10, password || "");
            } else {
                await window.go.main.App.ProcessSignal(pid, actionType);
            }

            setActionStatus({ type: 'success', msg: `Action ${actionType} sent successfully to PID ${pid}.` });
            fetchProcesses();
            if (setError) {
                setSudoPrompt(null);
            } else {
                setActionTarget({ target: null, type: null });
            }
        } catch (e) {
            const errText = String(e);
            if (errText.includes('ELEVATION_REQUIRED')) {
                const t = actionTarget.target || [...processes].flatMap(p => p.children ? [p, ...p.children] : p.processes ? p.processes : [p]).find(x => x.pid === pid);
                setSudoPrompt({ target: t, type: actionType });
                setActionTarget({ target: null, type: null });
            } else if (errText.includes('Incorrect password') || errText.includes('Insufficient permissions')) {
                if (setError) {
                    setError("Incorrect password or insufficient permissions.");
                } else {
                    setRowErrors(prev => ({ ...prev, [pid]: "Insufficient permissions to change priority." }));
                    setTimeout(() => setRowErrors(prev => ({ ...prev, [pid]: null })), 4000);
                    setActionTarget({ target: null, type: null });
                }
            } else {
                if (setError) {
                    setError(errText || 'Failed to execute action.');
                } else {
                    setActionStatus({ type: 'error', msg: errText || 'Failed to execute action.' });
                    setActionTarget({ target: null, type: null });
                }
            }
        }
        setTimeout(() => setActionStatus(null), 5000);
    };

    const toggleExpand = (id) => {
        setExpandedNodes(prev => ({ ...prev, [id]: !prev[id] }));
    };

    const filterSortProcess = (list) => {
        let filtered = list;
        if (search) {
            filtered = list.filter(p => (p.name || '').toLowerCase().includes(search.toLowerCase()));
        }
        if (onlyRisky) {
            filtered = filtered.filter(p => p.cpu_percent > 50 || p.memory_trend === 'up' || p.is_zombie);
        }

        filtered.sort((a, b) => {
            if (sortBy === 'cpu') return (b.cpu_percent || 0) - (a.cpu_percent || 0);
            if (sortBy === 'ram') return (b.memory_percent || 0) - (a.memory_percent || 0);
            if (sortBy === 'threads') return (b.num_threads || 0) - (a.num_threads || 0);
            return 0;
        });
        return filtered;
    };

    const MiniSparkline = ({ data, color }) => {
        if (!data || data.length === 0) return <div className="w-16 h-4 opacity-20 bg-white/5 rounded"></div>;
        const chartData = data.map((v, i) => ({ val: v, x: i }));
        return (
            <div className="w-16 h-6 inline-block">
                <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={chartData}>
                        <Line type="monotone" dataKey="val" stroke={color} strokeWidth={1.5} dot={false} isAnimationActive={false} />
                    </LineChart>
                </ResponsiveContainer>
            </div>
        );
    };

    const renderProcessRow = (p, depth = 0, isGroup = false) => {
        // Construct unique ID
        const id = p.pid ? `tree-${p.pid}` : `group-${p.name}`;
        const hasChildren = isGroup ? (p.processes && p.processes.length > 0) : (p.children && p.children.length > 0);
        const isExpanded = expandedNodes[id];

        // Risky Flags
        const isLeaking = p.memory_trend === 'up';
        const isSpiking = p.cpu_percent > 60;

        const reniceDisabled = p.is_system || p.username === 'root';
        const isSelected = selectedRow === id;

        return (
            <React.Fragment key={id}>
                <div onClick={() => setSelectedRow(isSelected ? null : id)} className={`grid grid-cols-12 gap-3 p-3 rounded-lg hover:bg-white/5 transition-colors items-center text-xs border ${isSelected ? 'border-white/20 bg-white/5' : 'border-transparent hover:border-white/5'} group relative overflow-hidden ${depth > 0 ? 'bg-black/20 mt-1 mb-1' : ''}`} style={{ marginLeft: `${depth * 1.5}rem` }}>

                    <div className="col-span-3 font-medium flex items-center gap-2 truncate">
                        {hasChildren ? (
                            <button onClick={(e) => { e.stopPropagation(); toggleExpand(id); }} className="p-0.5 hover:bg-white/10 rounded">
                                {isExpanded ? <ChevronDown className="w-3 h-3 text-white/70" /> : <ChevronRight className="w-3 h-3 text-white/70" />}
                            </button>
                        ) : <span className="w-4 inline-block"></span>}

                        <div className={`w-1.5 h-1.5 rounded-full flex-shrink-0 ${p.is_system ? 'bg-warning animate-pulse' : 'bg-success'}`} title={p.is_system ? 'System' : 'User'}></div>
                        <span className="truncate" title={p.name}>{p.name} {p.docker_id && <span className="text-[9px] bg-neon-blue/20 text-neon-blue px-1 rounded ml-1">DOCKER</span>} {p.is_system && <span className="text-[9px] bg-warning/20 text-warning px-1 rounded ml-1 border border-warning/30" title="Protected process – termination disabled">Critical System Process</span>}</span>
                    </div>

                    <div className="col-span-1 text-white/50 font-mono truncate">{p.pid || '-'}</div>
                    <div className="col-span-1 text-white/50 truncate" title={p.username}>{p.username || '-'}</div>

                    <div className="col-span-2 flex items-center gap-2">
                        <MiniSparkline data={p.cpu_history} color={isSpiking ? '#f03a47' : 'var(--accent-color)'} />
                        <span className={`font-mono w-10 text-right ${isSpiking ? 'text-danger font-bold' : ''}`}>{(p.cpu_percent || 0).toFixed(1)}%</span>
                    </div>

                    <div className="col-span-2 flex items-center gap-2">
                        <MiniSparkline data={p.memory_history} color={isLeaking ? '#ffb84c' : '#ffffff70'} />
                        <span className={`font-mono w-10 text-right ${isLeaking ? 'text-warning font-bold' : ''}`}>{(p.memory_percent || 0).toFixed(1)}%</span>
                        {isLeaking && <AlertTriangle className="w-3 h-3 text-warning ml-1" title="Sustained memory growth detected" />}
                    </div>

                    <div className="col-span-1 opacity-60 font-mono text-center">{p.num_threads || p.count || '-'}</div>
                    <div className="col-span-1 opacity-60 font-mono text-center">
                        {p.open_ports?.length > 0 ? <span className="bg-neon-blue/20 text-neon-blue px-1.5 py-0.5 rounded text-[10px]">{p.open_ports.length}</span> : (p.num_fds || '-')}
                    </div>

                    <div className="col-span-1 flex justify-end gap-1">
                        {(!isGroup || depth > 0) && !settings.secureMode && (
                            <>
                                <button onClick={(e) => { e.stopPropagation(); setActionTarget({ target: p, type: 'stop' }); }} disabled={p.is_system} className={`p-1.5 rounded transition-colors ${p.is_system ? 'opacity-30 cursor-not-allowed grayscale' : 'hover:bg-warning/20 text-warning'}`} title={p.is_system ? 'Protected system process – termination disabled' : 'Graceful Stop'}><Square className="w-3 h-3" /></button>
                                <button onClick={(e) => { e.stopPropagation(); setActionTarget({ target: p, type: 'kill' }); }} disabled={p.is_system} className={`p-1.5 rounded transition-colors ${p.is_system ? 'opacity-30 cursor-not-allowed grayscale' : 'hover:bg-danger/20 text-danger'}`} title={p.is_system ? 'Protected system process – termination disabled' : 'Force Kill'}><X className="w-3 h-3" /></button>
                                <button onClick={(e) => { e.stopPropagation(); setActionTarget({ target: p, type: 'renice' }); }} disabled={reniceDisabled} className={`p-1.5 rounded transition-colors ${reniceDisabled ? 'opacity-30 cursor-not-allowed grayscale' : 'hover:bg-neon-blue/20 text-neon-blue'}`} title={reniceDisabled ? 'Requires elevated privileges / Protected' : 'High Priority'}><Play className="w-3 h-3" /></button>
                            </>
                        )}
                    </div>
                </div>

                {rowErrors[p.pid] && (
                    <div className="text-[10px] text-danger bg-danger/10 border border-danger/20 rounded px-2 py-1 mx-3 mt-1 slide-in-from-top-1 animate-in">
                        {rowErrors[p.pid]}
                    </div>
                )}

                {isExpanded && hasChildren && (
                    <div className="animate-in slide-in-from-top-2 fade-in duration-200">
                        {isGroup
                            ? p.processes.map(child => renderProcessRow({ ...child, pid: child.pid }, depth + 1, false))
                            : p.children.map(child => renderProcessRow(child, depth + 1, false))
                        }
                    </div>
                )}
            </React.Fragment>
        );
    };

    const renderedProcesses = filterSortProcess([...processes]);

    return (
        <div className="h-full flex flex-col animate-in fade-in zoom-in-95 duration-500">

            {/* Intelligence Header Bar */}
            <div className="flex flex-col xl:flex-row justify-between xl:items-end mb-4 gap-4">
                <div>
                    <h2 className="text-3xl font-light tracking-wide mb-1 flex items-center gap-3">
                        Advanced <span className="text-neon-blue font-bold">Processes</span>
                    </h2>
                    <p className="text-text-off-white/60 text-sm tracking-wide">Deep process inspection and strict execution control</p>
                </div>

                <div className="flex gap-3 text-xs bg-black/40 p-2 rounded-xl border border-white/5 backdrop-blur-md items-center">
                    <div className="px-3 border-r border-white/10 flex items-center gap-2"><Layers className="w-4 h-4 text-neon-blue" /> Total: {stats.total}</div>
                    <div className={`px-3 border-r border-white/10 flex items-center gap-2 ${stats.highCpu > 0 ? 'text-danger' : ''}`}><Cpu className="w-4 h-4" /> High Load: {stats.highCpu}</div>
                    <div className={`px-3 border-r border-white/10 flex items-center gap-2 ${stats.leaking > 0 ? 'text-warning' : ''}`}><Database className="w-4 h-4" /> Leaking: {stats.leaking}</div>
                    <div className={`px-3 flex items-center gap-2 ${stats.zombies > 0 ? 'text-danger' : 'text-white/50'}`}><AlertTriangle className="w-4 h-4" /> Zombies: {stats.zombies}</div>
                </div>
            </div>

            {/* Controls Bar */}
            <div className="flex flex-wrap gap-4 items-center mb-4">
                <div className="flex bg-dark-card/50 rounded-xl p-1 border border-white/10 h-10">
                    {['tree', 'grouped', 'list'].map(m => (
                        <button key={m} onClick={() => setViewMode(m)} className={`px-3 py-1 text-sm font-medium rounded-lg transition-colors capitalize ${viewMode === m ? 'bg-white/10 text-white shadow-sm' : 'text-text-off-white/50 hover:text-white'}`}>{m}</button>
                    ))}
                </div>

                <div className="relative">
                    <Search className="w-4 h-4 absolute left-3 top-1/2 transform -translate-y-1/2 text-text-off-white/50" />
                    <input type="text" placeholder="Fuzzy search apps..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9 pr-4 py-2 h-10 rounded-xl bg-dark-card/50 border border-white/10 focus:border-neon-blue outline-none transition-all placeholder-white/30 text-sm w-48 shadow-[inset_0_2px_4px_rgba(0,0,0,0.2)]" />
                </div>

                <select value={sortBy} onChange={e => setSortBy(e.target.value)} className="px-3 py-2 h-10 rounded-xl bg-dark-card/50 border border-white/10 focus:border-neon-blue outline-none transition-all text-sm appearance-none cursor-pointer">
                    <option value="cpu">Sort Highest CPU</option>
                    <option value="ram">Sort Highest RAM</option>
                    <option value="threads">Sort Most Threads</option>
                </select>

                <label className="flex items-center gap-2 text-sm cursor-pointer ml-auto bg-black/20 px-3 py-2 rounded-xl border border-white/5 hover:bg-white/5 transition-colors">
                    <input type="checkbox" checked={onlyRisky} onChange={e => setOnlyRisky(e.target.checked)} className="accent-warning" />
                    Show Only Risky (CPU/Leak)
                </label>
            </div>

            {/* Notifications */}
            {actionStatus && (
                <div className={`mb-4 p-3 rounded-lg flex items-center gap-3 border backdrop-blur-md animate-in slide-in-from-top-4 ${actionStatus.type === 'success' ? 'bg-success/10 border-success/30 text-success' : 'bg-danger/10 border-danger/30 text-danger'}`}>
                    {actionStatus.type === 'success' ? <CheckCircle className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                    <span className="text-xs font-bold uppercase tracking-wider">{actionStatus.msg}</span>
                </div>
            )}

            {/* List Table */}
            <div className="flex-1 glass-panel overflow-hidden flex flex-col">
                <div className="grid grid-cols-12 gap-3 p-3 bg-white/5 border-b border-white/10 font-bold text-[10px] text-text-off-white/70 uppercase tracking-widest pl-6">
                    <div className="col-span-3">Process Name</div>
                    <div className="col-span-1 text-center">PID</div>
                    <div className="col-span-1">User</div>
                    <div className="col-span-2 text-right pr-6">CPU (60s)</div>
                    <div className="col-span-2 text-right pr-6">RAM Trend</div>
                    <div className="col-span-1 text-center" title="Threads / App Count">Thrds</div>
                    <div className="col-span-1 text-center" title="File Descriptors / Ports">FDs/Ports</div>
                    <div className="col-span-1 text-right">Actions</div>
                </div>

                <div className="flex-1 overflow-y-auto p-2 space-y-1">
                    {renderedProcesses.length === 0 ? (
                        <div className="h-full flex items-center justify-center text-white/30 text-sm">No matched operations</div>
                    ) : (
                        renderedProcesses.map(p => renderProcessRow(p, 0, viewMode === 'grouped'))
                    )}
                </div>
            </div>

            <SignalModal target={actionTarget.target} action={actionTarget.type} onClose={() => setActionTarget({ target: null, type: null })} onConfirm={handleAction} />
            <SudoModal target={sudoPrompt?.target} action={sudoPrompt?.type} onClose={() => setSudoPrompt(null)} onConfirm={handleAction} />
        </div>
    );
};

export default Processes;
