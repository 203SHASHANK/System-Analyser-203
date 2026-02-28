import React, { useEffect, useState, memo } from 'react';
import { Layers, Cpu, Database, HardDrive, Wifi, Activity, ShieldAlert, Zap, Clock, Server, Monitor, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { AreaChart, Area, LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, RadialBarChart, RadialBar, Legend } from 'recharts';

const formatSpeed = (bytesPerSec) => {
    if (bytesPerSec === 0) return '0.0 KB/s';
    if (bytesPerSec < 1024 * 1024) return (bytesPerSec / 1024).toFixed(1) + ' KB/s';
    return (bytesPerSec / 1024 / 1024).toFixed(1) + ' MB/s';
};
const formatMB = (bytes) => (bytes / 1024 / 1024).toFixed(1) + ' MB';
const formatBytes = (bytes) => (bytes / 1024 / 1024 / 1024).toFixed(1) + ' GB';
const formatUptime = (seconds) => {
    const d = Math.floor(seconds / (3600 * 24));
    const h = Math.floor(seconds % (3600 * 24) / 3600);
    const m = Math.floor(seconds % 3600 / 60);
    return `${d}d ${h}h ${m}m`;
};

const StatCard = memo(({ title, icon: Icon, value, subtitle, trend, children, status = 'normal' }) => {
    const statusColors = {
        normal: 'text-success shadow-success/10 border-success/20',
        warning: 'text-warning shadow-warning/10 border-warning/20',
        critical: 'text-danger shadow-danger/10 border-danger/20',
        info: 'text-neon-blue shadow-neon-blue/10 border-neon-blue/20'
    };

    return (
        <div className={`p-4 glass-panel flex flex-col transition-all hover:bg-white/5 duration-300 border-l-4 ${statusColors[status].split(' ')[0].replace('text-', 'border-')}`}>
            <div className="flex justify-between items-start mb-2">
                <div className="flex items-center gap-2">
                    <Icon className={`w-4 h-4 ${statusColors[status].split(' ')[0]}`} />
                    <h3 className="text-text-off-white/70 text-xs font-semibold uppercase tracking-wider">{title}</h3>
                </div>
                {trend && (
                    <div className={`px-2 py-0.5 rounded text-[10px] font-bold tracking-wider uppercase border ${statusColors[status].replace('text-', 'bg-').replace('shadow-', '').replace('border-', '')} bg-opacity-10`}>
                        {trend}
                    </div>
                )}
            </div>
            <div className="text-2xl font-bold mt-1 text-white">{value}</div>
            {subtitle && <div className="text-[10px] text-text-off-white/50 mt-1 uppercase tracking-wide truncate">{subtitle}</div>}
            {children && (
                <div className="flex-1 mt-3 w-full relative z-0 min-h-[60px]">
                    {children}
                </div>
            )}
        </div>
    );
});

const InsightPanel = memo(({ insights }) => {
    return (
        <div className="glass-panel p-4 flex flex-col h-full border border-white/5">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-text-off-white/70 mb-4 flex items-center gap-2">
                <Zap className="w-4 h-4 text-warning" /> System Alerts
            </h3>
            <div className="flex-1 overflow-y-auto space-y-3 custom-scrollbar pr-2">
                {insights && insights.map((insight, idx) => (
                    <div key={idx} className={`p-3 rounded-md border-l-2 bg-black/20 text-sm flex gap-3 items-start
                        ${insight.severity === 'critical' ? 'border-danger text-danger/90' :
                            insight.severity === 'warning' ? 'border-warning text-warning/90' : 'border-success text-success/90'}`}>
                        {insight.severity === 'critical' ? <ShieldAlert className="w-4 h-4 mt-0.5" /> :
                            insight.severity === 'warning' ? <AlertTriangle className="w-4 h-4 mt-0.5" /> : <CheckCircle2 className="w-4 h-4 mt-0.5" />}
                        <span className="leading-snug">{insight.message}</span>
                    </div>
                ))}
            </div>
        </div>
    );
});


const Dashboard = () => {
    const [data, setData] = useState(null);
    const [history, setHistory] = useState([]);

    // Load Settings
    const getSettings = () => {
        const stored = localStorage.getItem('osa_settings');
        if (stored) return JSON.parse(stored);
        return {
            autoRefreshInterval: '3',
            realtimeUpdates: true,
            showHealthScore: true,
            showCpuWidget: true,
            showRamWidget: true,
            showNetworkWidget: true,
            showDiskWidget: true
        };
    };
    const [settings, setSettings] = useState(getSettings());

    useEffect(() => {
        const handleSettingsUpdate = () => setSettings(getSettings());
        window.addEventListener('osa_settings_updated', handleSettingsUpdate);
        return () => window.removeEventListener('osa_settings_updated', handleSettingsUpdate);
    }, []);

    const fetchData = async () => {
        try {
            const [advRes, histRes] = await Promise.all([
                window.go.main.App.GetDashboardAdvanced(),
                window.go.main.App.GetDashboardHistory()
            ]);
            setData(advRes);
            if (histRes && histRes.history) {
                // Map timestamp to readable time
                const formattedHistory = histRes.history.map(h => ({
                    ...h,
                    time: new Date(h.timestamp * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                }));
                // Only keep last 60 points (1 hour view if 1 min interval) for the UI performance
                setHistory(formattedHistory.slice(-60));
            }
        } catch (e) {
            console.error(e);
        }
    };

    useEffect(() => {
        if (!settings.realtimeUpdates) return;

        fetchData();
        const intervalMs = parseInt(settings.autoRefreshInterval || '3') * 1000;
        const int = setInterval(fetchData, intervalMs);
        return () => clearInterval(int);
    }, [settings.autoRefreshInterval, settings.realtimeUpdates]);

    if (!data || !data.system) {
        return (
            <div className="flex h-full items-center justify-center">
                <Activity className="w-16 h-16 animate-spin text-neon-blue" />
                <h2 className="ml-4 text-xl tracking-widest uppercase">Initializing Intelligence Hub...</h2>
            </div>
        );
    }

    const { system, security, intelligence, network } = data;

    // Derived Statuses
    const cpuStatus = system.cpu_usage > 85 ? 'critical' : system.cpu_usage > 60 ? 'warning' : 'normal';
    const ramStatus = system.ram_usage > 90 ? 'critical' : system.ram_usage > 70 ? 'warning' : 'normal';
    const diskStatus = system.storage_usage > 90 ? 'critical' : system.storage_usage > 75 ? 'warning' : 'normal';

    const securityStatus = (security.failed_ssh_attempts > 10 || security.root_login_detected || security.suspicious_ports?.length > 0 || security.firewall_status !== 'active') ? 'critical' : 'normal';

    // Per-core data mapping for Recharts
    const perCoreData = system.per_core_cpu.map((val, idx) => ({ name: `Core ${idx}`, value: parseFloat(val.toFixed(1)) }));

    return (
        <div className="space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-700 max-w-full overflow-hidden">

            {/* Context Awareness Top Bar */}
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center bg-black/40 p-4 rounded-xl shadow-lg border border-white/5 backdrop-blur-md gap-4">
                <div className="flex items-center gap-4">
                    <div className="bg-neon-blue/20 p-2 rounded-lg border border-neon-blue/30 text-neon-blue">
                        <Monitor className="w-6 h-6" />
                    </div>
                    <div>
                        <h2 className="text-xl font-bold tracking-wide flex items-center gap-2">
                            {system.hostname} <span className="text-xs px-2 py-0.5 rounded bg-white/10 text-white/70 font-mono">UBUNTU {system.kernel.split('-')[0]}</span>
                        </h2>
                        <div className="flex gap-4 text-xs text-text-off-white/50 font-mono mt-1">
                            <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> Uptime: {formatUptime(system.uptime)}</span>
                            <span>Load: {system.load_avg_1.toFixed(2)}, {system.load_avg_5.toFixed(2)}, {system.load_avg_15.toFixed(2)}</span>
                        </div>
                    </div>
                </div>

                <div className="flex items-center gap-4 text-sm font-medium">
                    {!settings.realtimeUpdates && (
                        <span className="text-warning flex items-center gap-2 bg-warning/10 px-3 py-1.5 rounded-lg border border-warning/30">
                            <AlertTriangle className="w-4 h-4" /> Paused
                        </span>
                    )}
                </div>
            </div>

            {/* Core Metrics Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">

                {/* Health Score Aggregator */}
                {settings.showHealthScore && (
                    <div className="p-4 glass-panel border border-white/5 flex items-center justify-between">
                        <div>
                            <h3 className="text-xs font-semibold uppercase tracking-wider text-text-off-white/70 mb-1">System Health</h3>
                            <div className="text-3xl font-bold text-white mb-1 flex items-baseline gap-2">
                                {intelligence.dynamic_score} <span className="text-sm text-white/40">/ 100</span>
                            </div>
                            <div className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded inline-block ${intelligence.score_trend === 'down' ? 'bg-danger/20 text-danger' : 'bg-success/20 text-success'}`}>
                                Trend: {intelligence.score_trend}
                            </div>
                        </div>
                        <div className="h-20 w-20">
                            <ResponsiveContainer width="100%" height="100%">
                                <RadialBarChart
                                    cx="50%" cy="50%" innerRadius="70%" outerRadius="100%" data={[
                                        { name: 'Health', value: intelligence.dynamic_score, fill: intelligence.dynamic_score > 80 ? 'var(--accent-color)' : intelligence.dynamic_score > 50 ? '#ffb84c' : '#f03a47' }
                                    ]} startAngle={90} endAngle={-270}
                                >
                                    <RadialBar background={{ fill: 'var(--text-color)', opacity: 0.1 }} clockWise dataKey="value" cornerRadius={10} />
                                </RadialBarChart>
                            </ResponsiveContainer>
                        </div>
                    </div>
                )}

                {settings.showCpuWidget && (
                    <StatCard title="Global CPU" icon={Cpu} value={`${system.cpu_usage.toFixed(1)}%`} status={cpuStatus}>
                        <ResponsiveContainer width="100%" height={60}>
                            <AreaChart data={history}>
                                <Area type="monotone" dataKey="cpu_usage" stroke={cpuStatus === 'critical' ? '#f03a47' : 'var(--accent-color)'} strokeWidth={2} fillOpacity={0.2} fill={cpuStatus === 'critical' ? '#f03a47' : 'var(--accent-color)'} isAnimationActive={false} />
                            </AreaChart>
                        </ResponsiveContainer>
                    </StatCard>
                )}

                {settings.showRamWidget && (
                    <StatCard title="Memory Pressure" icon={Database} value={`${system.ram_usage.toFixed(1)}%`} subtitle={`Used: ${formatBytes(system.ram_used)}`} status={ramStatus}>
                        <div className="text-[10px] font-mono mt-1 text-white/50 flex justify-between">
                            <span>Cache: {formatBytes(system.ram_cached)}</span>
                            <span>Swap: {system.swap_usage.toFixed(1)}%</span>
                        </div>
                        <div className="w-full h-1.5 bg-white/10 rounded-full mt-2 overflow-hidden flex">
                            <div className="bg-neon-blue h-full" style={{ width: `${(system.ram_used / system.ram_total) * 100}%` }}></div>
                            <div className="bg-warning h-full opacity-50" style={{ width: `${(system.ram_cached / system.ram_total) * 100}%` }}></div>
                            <div className="bg-white/30 h-full" style={{ width: `${(system.ram_buffers / system.ram_total) * 100}%` }}></div>
                        </div>
                    </StatCard>
                )}

                {settings.showDiskWidget && (
                    <StatCard title="Disk I/O Activity" icon={HardDrive} value={`${system.storage_usage.toFixed(1)}%`} subtitle={`Read: ${formatMB(system.disk_io.read_bytes)} | Write: ${formatMB(system.disk_io.write_bytes)}`} status={diskStatus}>
                        <ResponsiveContainer width="100%" height={60}>
                            <BarChart data={[{ name: 'IOPS', read: system.disk_io.read_count % 1000, write: system.disk_io.write_count % 1000 }]}>
                                <Bar dataKey="read" fill="var(--accent-color)" radius={[2, 2, 0, 0]} />
                                <Bar dataKey="write" fill="#ffb84c" radius={[2, 2, 0, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </StatCard>
                )}

            </div>

            {/* Middle Section: Granular Details */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 h-[350px]">

                {/* Per Core CPU */}
                <div className="glass-panel p-4 border border-white/5 flex flex-col h-full lg:col-span-1">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-text-off-white/70 mb-4 flex justify-between">
                        <span>Per-Core utilization</span>
                        <span className="text-neon-blue">{system.per_core_cpu.length} Cores</span>
                    </h3>
                    <div className="flex-1 overflow-y-auto custom-scrollbar pr-2 space-y-2">
                        {perCoreData.map((core, i) => (
                            <div key={i} className="flex items-center gap-3 text-xs font-mono">
                                <span className="w-12 text-white/50">CPU{i}</span>
                                <div className="flex-1 h-2 bg-white/5 rounded-full overflow-hidden relative">
                                    <div className={`absolute top-0 left-0 h-full rounded-full transition-all duration-300 ${core.value > 85 ? 'bg-danger' : core.value > 60 ? 'bg-warning' : 'bg-neon-blue'}`} style={{ width: `${core.value}%` }}></div>
                                </div>
                                <span className="w-10 text-right">{core.value}%</span>
                            </div>
                        ))}
                    </div>
                </div>

                {/* History Multi-Chart */}
                <div className="glass-panel p-4 border border-white/5 flex flex-col h-full lg:col-span-2 relative">
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-text-off-white/70 mb-4 flex items-center justify-between">
                        <span className="flex items-center gap-2"><Layers className="w-4 h-4" /> 1H Historical Performance Overlay</span>
                        <div className="text-[10px] flex items-center gap-3 font-mono">
                            <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-neon-blue"></div> CPU</span>
                            <span className="flex items-center gap-1"><div className="w-2 h-2 rounded-full bg-warning"></div> RAM</span>
                        </div>
                    </h3>
                    <div className="flex-1 w-full min-h-0">
                        {history.length > 0 ? (
                            <ResponsiveContainer width="100%" height="100%">
                                <LineChart data={history} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="var(--text-color)" strokeOpacity={0.1} vertical={false} />
                                    <XAxis dataKey="time" stroke="var(--text-color)" strokeOpacity={0.5} fontSize={10} tickMargin={10} minTickGap={30} />
                                    <YAxis stroke="var(--text-color)" strokeOpacity={0.5} fontSize={10} tickFormatter={(val) => `${val}%`} />
                                    <Tooltip contentStyle={{ backgroundColor: 'var(--bg-color)', border: '1px solid var(--card-color)', borderRadius: '8px', color: 'var(--text-color)', fontSize: '12px' }} />
                                    <Line type="monotone" dataKey="cpu_usage" name="CPU" stroke="var(--accent-color)" strokeWidth={2} dot={false} isAnimationActive={false} />
                                    <Line type="monotone" dataKey="ram_usage" name="RAM" stroke="#ffb84c" strokeWidth={2} dot={false} isAnimationActive={false} />
                                </LineChart>
                            </ResponsiveContainer>
                        ) : (
                            <div className="h-full flex items-center justify-center text-white/30 text-sm italic">Accumulating historical data...</div>
                        )}
                    </div>
                </div>

            </div>

            {/* Bottom Section: Network & Intel */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 h-[250px]">

                {/* Network Interfaces */}
                {settings.showNetworkWidget ? (
                    <div className="glass-panel p-4 border border-white/5 flex flex-col h-full">
                        <h3 className="text-xs font-semibold uppercase tracking-wider text-text-off-white/70 mb-4 flex items-center justify-between">
                            <span className="flex items-center gap-2"><Wifi className="w-4 h-4" /> Network Activity (Live)</span>
                            <span className={`text-[10px] uppercase font-bold px-2 py-0.5 rounded ${network.interfaces && network.interfaces.length > 0 ? 'bg-success/20 text-success' : 'bg-danger/20 text-danger'}`}>
                                {network.interfaces && network.interfaces.length > 0 ? 'Connected' : 'Disconnected'}
                            </span>
                        </h3>
                        <div className="flex-1 overflow-y-auto custom-scrollbar pr-2 space-y-3">
                            {network.interfaces && network.interfaces.length > 0 ? network.interfaces.map(iface => (
                                <div key={iface.name} className="bg-black/20 p-2 rounded border border-white/5 flex flex-col sm:flex-row justify-between sm:items-center text-xs gap-3">
                                    <span className="font-mono font-bold text-white/80">{iface.name}</span>
                                    <div className="flex gap-4">
                                        <div className="text-success flex items-center gap-1"><ArrowDown /> <span className="text-white/40 text-[10px] uppercase hidden md:inline">Download</span> {formatSpeed(iface.bytes_recv)}</div>
                                        <div className="text-neon-blue flex items-center gap-1"><ArrowUp /> <span className="text-white/40 text-[10px] uppercase hidden md:inline">Upload</span> {formatSpeed(iface.bytes_sent)}</div>
                                    </div>
                                </div>
                            )) : (
                                <div className="h-full flex items-center justify-center text-white/40 italic text-sm">
                                    No active network traffic detected.
                                </div>
                            )}
                        </div>
                    </div>
                ) : <div className="hidden"></div>}

                {/* Intelligence Panel */}
                <div className="lg:col-span-1 h-full">
                    <InsightPanel insights={intelligence.insights} />
                </div>

                {/* Security Signals */}
                <StatCard title="Security Status" icon={ShieldAlert} value={securityStatus === 'normal' ? 'Safe' : 'Action Needed'} status={securityStatus}>
                    <div className="flex flex-col gap-3 mt-2 h-full text-xs text-white/80">
                        <div className="flex items-start gap-2">
                            <div className={`w-2 h-2 mt-1 rounded-full flex-shrink-0 ${security.failed_ssh_attempts > 0 ? (security.failed_ssh_attempts > 10 ? 'bg-danger' : 'bg-warning') : 'bg-success'}`}></div>
                            <span className="leading-snug">{security.failed_ssh_attempts > 0 ? `${security.failed_ssh_attempts} failed SSH login attempts detected.` : "No failed SSH login attempts detected."}</span>
                        </div>
                        <div className="flex items-start gap-2">
                            <div className={`w-2 h-2 mt-1 rounded-full flex-shrink-0 ${security.firewall_status.includes('active') ? 'bg-success' : 'bg-danger'}`}></div>
                            <span className="leading-snug">{security.firewall_status.includes('active') ? "Firewall is enabled." : "Firewall is disabled."}</span>
                        </div>
                        <div className="flex items-start gap-2">
                            <div className={`w-2 h-2 mt-1 rounded-full flex-shrink-0 ${security.root_login_detected ? 'bg-warning' : 'bg-success'}`}></div>
                            <span className="leading-snug">{security.root_login_detected ? "Root login activity detected." : "No root login activity detected."}</span>
                        </div>
                    </div>
                </StatCard>

            </div>
        </div>
    );
};

// Simple arrow helpers for network
const ArrowDown = () => <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M12 5v14M19 12l-7 7-7-7" /></svg>;
const ArrowUp = () => <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M12 19V5M5 12l7-7 7 7" /></svg>;

export default Dashboard;
