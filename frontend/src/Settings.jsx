import React, { useEffect, useState, useRef } from 'react';
import { Settings as SettingsIcon, Palette, Layout, Box, Activity, Shield, Terminal, Save, RotateCcw, Download, Upload } from 'lucide-react';

const DEFAULT_SETTINGS = {
    // Appearance
    themeMode: 'Dark', // Dark, Light, System
    accentColor: 'neon-blue',
    compactMode: false,
    animationsEnabled: true,

    // Dashboard
    showCpuWidget: true,
    showRamWidget: true,
    showNetworkWidget: true,
    showDiskWidget: true,
    autoRefreshInterval: '3', // seconds
    realtimeUpdates: true,
    showHealthScore: true,

    // Docker
    dockerLogTail: '100', // 50, 100, 200
    dockerAutoScroll: true,
    dockerLiveStreamDefault: true,
    dockerConfirmRestart: true,

    // Services
    servicesConfirmAction: true,
    servicesShowActiveOnly: false,
    servicesLiveLogs: true,

    // System & Security
    secureMode: false,
    requireDestructiveConfirm: true
};

const Settings = () => {
    const [settings, setSettings] = useState(DEFAULT_SETTINGS);
    const [savedBanner, setSavedBanner] = useState(false);
    const fileInputRef = useRef(null);

    const [devInfo, setDevInfo] = useState(null);

    // Load from local storage on mount
    useEffect(() => {
        const stored = localStorage.getItem('osa_settings');
        if (stored) {
            try {
                setSettings({ ...DEFAULT_SETTINGS, ...JSON.parse(stored) });
            } catch (e) {
                console.error("Failed to parse settings", e);
            }
        }

        // Fetch Developer Info via Wails binding
        if (window.go && window.go.main && window.go.main.App) {
            window.go.main.App.GetDeveloperInfo().then(setDevInfo).catch(console.error);
        }
    }, []);

    // Helper to update a single setting
    const updateSetting = (key, value) => {
        const newSettings = { ...settings, [key]: value };
        setSettings(newSettings);
        localStorage.setItem('osa_settings', JSON.stringify(newSettings));
        window.dispatchEvent(new Event('osa_settings_updated'));

        // Show saved banner
        setSavedBanner(true);
        setTimeout(() => setSavedBanner(false), 2000);
    };

    const handleReset = () => {
        if (window.confirm("Are you sure you want to reset all settings to defaults?")) {
            setSettings(DEFAULT_SETTINGS);
            localStorage.setItem('osa_settings', JSON.stringify(DEFAULT_SETTINGS));
            window.dispatchEvent(new Event('osa_settings_updated'));
            setSavedBanner(true);
            setTimeout(() => setSavedBanner(false), 2000);
        }
    };

    const handleExport = () => {
        const blob = new Blob([JSON.stringify(settings, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `ubuntu_analyzer_settings.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    };

    const handleImportClick = () => {
        fileInputRef.current?.click();
    };

    const handleImportChange = (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (event) => {
            try {
                const imported = JSON.parse(event.target.result);
                setSettings({ ...DEFAULT_SETTINGS, ...imported });
                localStorage.setItem('osa_settings', JSON.stringify({ ...DEFAULT_SETTINGS, ...imported }));
                window.dispatchEvent(new Event('osa_settings_updated'));

                setSavedBanner(true);
                setTimeout(() => setSavedBanner(false), 2000);
            } catch (err) {
                alert("Invalid JSON settings file.", err);
            }
        };
        reader.readAsText(file);
        e.target.value = null; // reset input
    };

    // UI Components
    const Section = ({ title, icon: Icon, children }) => (
        <div className="mb-8 bg-dark-card/30 border border-white/5 rounded-2xl p-6 lg:p-8 animate-in slide-in-from-bottom-4 duration-500 shadow-sm relative overflow-hidden">
            <div className="flex items-center gap-3 mb-6 border-b border-white/10 pb-4">
                <div className="p-2 bg-white/5 rounded-lg text-neon-blue">
                    <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-xl font-light tracking-wide">{title}</h3>
            </div>
            <div className="space-y-6">
                {children}
            </div>
        </div>
    );

    const Toggle = ({ label, description, checked, onChange }) => (
        <div className="flex items-center justify-between gap-4">
            <div className="flex-1 pr-8">
                <div className="font-medium text-white/90">{label}</div>
                {description && <div className="text-xs text-white/40 mt-1 leading-relaxed">{description}</div>}
            </div>
            <button
                role="switch"
                aria-checked={checked}
                onClick={() => onChange(!checked)}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus-visible:ring-2 focus-visible:ring-neon-blue ${checked ? 'bg-neon-blue' : 'bg-white/10'}`}
            >
                <span
                    aria-hidden="true"
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${checked ? 'translate-x-5' : 'translate-x-0'}`}
                />
            </button>
        </div>
    );

    const Select = ({ label, description, value, options, onChange }) => (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex-1 pr-8">
                <div className="font-medium text-white/90">{label}</div>
                {description && <div className="text-xs text-white/40 mt-1 leading-relaxed">{description}</div>}
            </div>
            <select
                value={value}
                onChange={(e) => onChange(e.target.value)}
                className="w-full sm:w-48 bg-dark-bg border border-white/10 rounded-lg px-3 py-2 text-sm focus:border-neon-blue focus:ring-1 focus:ring-neon-blue outline-none custom-select"
            >
                {options.map(opt => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
            </select>
        </div>
    );

    return (
        <div className="h-full flex flex-col animate-in fade-in zoom-in-95 duration-500 relative pb-10">
            {/* Header */}
            <div className="flex justify-between items-end mb-8 relative z-10">
                <div>
                    <h2 className="text-3xl font-light tracking-wide mb-1 flex items-center gap-3">
                        System <span className="text-neon-blue font-bold">Settings</span>
                    </h2>
                    <p className="text-text-off-white/60 text-sm tracking-wide">Customize your analyzer experience</p>
                </div>

                <div className="flex items-center gap-3">
                    {savedBanner && (
                        <span className="text-sm text-success animate-in slide-in-from-right-4 fade-in duration-300 flex items-center gap-2 mr-2">
                            <Save className="w-4 h-4" /> Saved
                        </span>
                    )}
                </div>
            </div>

            {/* Settings Layout */}
            <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar space-y-2">

                {/* Appearance */}
                <Section title="Appearance" icon={Palette}>
                    <Select
                        label="Theme Mode"
                        description="Application color template."
                        value={settings.themeMode}
                        options={[{ label: 'Dark Mode', value: 'Dark' }, { label: 'Light Mode', value: 'Light' }, { label: 'System Default', value: 'System' }]}
                        onChange={(v) => updateSetting('themeMode', v)}
                    />

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="flex-1 pr-8">
                            <div className="font-medium text-white/90">Accent Color</div>
                            <div className="text-xs text-white/40 mt-1">Primary color for active states and badges.</div>
                        </div>
                        <div className="flex items-center gap-3 w-full sm:w-auto">
                            {['neon-blue', 'success', 'warning', 'danger'].map(color => (
                                <button
                                    key={color}
                                    onClick={() => updateSetting('accentColor', color)}
                                    className={`w-8 h-8 rounded-full transition-transform ${settings.accentColor === color ? 'scale-110 ring-2 ring-white/50 ring-offset-2 ring-offset-dark-bg' : 'scale-90 opacity-50 hover:opacity-100 hover:scale-100'} ${color === 'neon-blue' ? 'bg-[#00f0ff] shadow-[0_0_10px_#00f0ff]' :
                                        color === 'success' ? 'bg-[#4cff6c] shadow-[0_0_10px_#4cff6c]' :
                                            color === 'warning' ? 'bg-[#ffb84c] shadow-[0_0_10px_#ffb84c]' :
                                                'bg-[#ff4c4c] shadow-[0_0_10px_#ff4c4c]'
                                        }`}
                                />
                            ))}
                        </div>
                    </div>

                    <Toggle
                        label="Compact Mode"
                        description="Reduce padding and spacing to fit more content on screen."
                        checked={settings.compactMode}
                        onChange={(v) => updateSetting('compactMode', v)}
                    />
                    <Toggle
                        label="Enable Animations"
                        description="Smooth transitions and hover effects globally."
                        checked={settings.animationsEnabled}
                        onChange={(v) => updateSetting('animationsEnabled', v)}
                    />
                </Section>

                {/* Dashboard */}
                <Section title="Dashboard" icon={Layout}>
                    <Select
                        label="Auto-refresh Interval"
                        description="How frequently to poll metrics from the backend."
                        value={settings.autoRefreshInterval}
                        options={[
                            { label: '1 Second (Aggressive)', value: '1' },
                            { label: '3 Seconds (Default)', value: '3' },
                            { label: '5 Seconds', value: '5' },
                            { label: '10 Seconds', value: '10' }
                        ]}
                        onChange={(v) => updateSetting('autoRefreshInterval', v)}
                    />
                    <Toggle
                        label="Real-time Updates"
                        description="Disable this to freeze the dashboard and stop polling."
                        checked={settings.realtimeUpdates}
                        onChange={(v) => updateSetting('realtimeUpdates', v)}
                    />
                    <Toggle
                        label="Show Health Score"
                        description="Display the AI-computed System Health Score overview."
                        checked={settings.showHealthScore}
                        onChange={(v) => updateSetting('showHealthScore', v)}
                    />
                </Section>

                {/* Docker */}
                <Section title="Docker Management" icon={Box}>
                    <Select
                        label="Default Log Tail Lines"
                        description="Initial number of log lines to stream when viewing a container."
                        value={settings.dockerLogTail}
                        options={[{ label: '50 Lines', value: '50' }, { label: '100 Lines', value: '100' }, { label: '200 Lines', value: '200' }]}
                        onChange={(v) => updateSetting('dockerLogTail', v)}
                    />
                    <Toggle
                        label="Auto-scroll Logs by Default"
                        description="Automatically snap to newest log lines on modal open."
                        checked={settings.dockerAutoScroll}
                        onChange={(v) => updateSetting('dockerAutoScroll', v)}
                    />
                    <Toggle
                        label="Confirm Before Container Restart"
                        description="Prompt confirmation dialog before stopping or restarting containers."
                        checked={settings.dockerConfirmRestart}
                        onChange={(v) => updateSetting('dockerConfirmRestart', v)}
                    />
                </Section>

                {/* OS Services */}
                <Section title="OS Services" icon={Activity}>
                    <Toggle
                        label="Confirm Before Mutating Status"
                        description="Require sudo password confirmation before start/stop/restart."
                        checked={settings.servicesConfirmAction}
                        onChange={(v) => updateSetting('servicesConfirmAction', v)}
                    />
                    <Toggle
                        label="Show Only Active Services"
                        description="Hide failed, dead, or inactive services by default."
                        checked={settings.servicesShowActiveOnly}
                        onChange={(v) => updateSetting('servicesShowActiveOnly', v)}
                    />
                    <Toggle
                        label="Allow Fetching System Logs (journalctl)"
                        description="Permit the dashboard to read OS service logs."
                        checked={settings.servicesLiveLogs}
                        onChange={(v) => updateSetting('servicesLiveLogs', v)}
                    />
                </Section>

                {/* System & Security */}
                <Section title="System & Security" icon={Shield}>
                    <Toggle
                        label="Secure Mode"
                        description="Restrict potentially dangerous actions globally across all modules."
                        checked={settings.secureMode}
                        onChange={(v) => updateSetting('secureMode', v)}
                    />
                    <Toggle
                        label="Destructive Confirmation Prompts"
                        description="Always ask before executing cleanup, clear, or delete tasks."
                        checked={settings.requireDestructiveConfirm}
                        onChange={(v) => updateSetting('requireDestructiveConfirm', v)}
                    />
                </Section>

                {/* Advanced */}
                <Section title="Advanced" icon={Terminal}>
                    <div className="flex flex-col sm:flex-row gap-4">
                        <input
                            type="file"
                            accept=".json"
                            ref={fileInputRef}
                            style={{ display: 'none' }}
                            onChange={handleImportChange}
                        />
                        <button onClick={handleExport} className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 text-white transition-colors text-sm font-medium">
                            <Download className="w-4 h-4" /> Export Config
                        </button>
                        <button onClick={handleImportClick} className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 text-white transition-colors text-sm font-medium">
                            <Upload className="w-4 h-4" /> Import Config
                        </button>
                        <button onClick={handleReset} className="flex-1 flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-danger/10 border border-danger/30 hover:bg-danger hover:text-white text-danger transition-colors text-sm font-medium">
                            <RotateCcw className="w-4 h-4" /> Reset Defaults
                        </button>
                    </div>
                </Section>

                {/* Developer Info Section */}
                {devInfo && (
                    <div className="mt-8 mb-4 p-6 bg-dark-card/30 border border-white/5 rounded-2xl flex flex-col md:flex-row items-center gap-6 animate-in slide-in-from-bottom-4 duration-700">
                        <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-neon-blue/20 to-purple-500/20 border border-white/10 flex items-center justify-center p-2 shadow-[0_0_30px_rgba(0,240,255,0.1)] flex-shrink-0">
                            {/* Simple SVG Avatar placeholder for Developer */}
                            <svg viewBox="0 0 24 24" fill="none" className="w-full h-full text-neon-blue drop-shadow-lg" stroke="currentColor" strokeWidth="1.5">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M17.25 6.75 22.5 12l-5.25 5.25m-10.5 0L1.5 12l5.25-5.25m7.5-3-4.5 16.5" />
                            </svg>
                        </div>
                        <div className="flex-1 text-center md:text-left">
                            <h3 className="text-xl font-bold text-white mb-1 tracking-wide">{devInfo.name}</h3>
                            <p className="text-sm text-neon-blue/80 font-mono mb-3">{devInfo.role}</p>
                            <div className="flex flex-wrap items-center justify-center md:justify-start gap-4 text-xs text-text-off-white/60">
                                <a href={`mailto:${devInfo.email}`} className="hover:text-neon-blue transition-colors flex items-center gap-1">
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"></path></svg>
                                    {devInfo.email}
                                </a>
                                <a href={devInfo.github} target="_blank" rel="noopener noreferrer" className="hover:text-white transition-colors flex items-center gap-1">
                                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23.957-.266 1.983-.399 3.003-.404 1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z" /></svg>
                                    GitHub
                                </a>
                                <a href={devInfo.website} target="_blank" rel="noopener noreferrer" className="hover:text-neon-blue transition-colors flex items-center gap-1">
                                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1"></path></svg>
                                    Portfolio
                                </a>
                            </div>
                        </div>
                        <div className="text-right hidden lg:block border-l border-white/10 pl-6 space-y-1">
                            <div className="text-xs uppercase tracking-widest text-white/40 mb-2">Project Version</div>
                            <div className="font-mono text-neon-blue font-bold tracking-wider">{devInfo.version}</div>
                            <div className="text-[10px] text-white/30 truncate max-w-[150px]">{devInfo.description}</div>
                        </div>
                    </div>
                )}

                {/* Footer Build Info */}
                <div className="text-center py-4 opacity-30 text-xs tracking-widest font-mono">
                    System Analyzer Desktop • OS Native Bindings
                </div>
            </div>
        </div>
    );
};

export default Settings;
