import React, { useState } from 'react';
import { Zap, Trash2, ShieldAlert, CheckCircle, XCircle, FileClock, Terminal } from 'lucide-react';

const Optimization = () => {
    const [actionStatus, setActionStatus] = useState(null);
    const [isLoading, setIsLoading] = useState(false);
    const [confirmTask, setConfirmTask] = useState(null);
    const [password, setPassword] = useState('');

    // Load Settings
    const getSettings = () => {
        const stored = localStorage.getItem('osa_settings');
        if (stored) return JSON.parse(stored);
        return {
            secureMode: true,
            requireDestructiveConfirm: true
        };
    };
    const [settings, setSettings] = useState(getSettings());

    React.useEffect(() => {
        const handleSettingsUpdate = () => setSettings(getSettings());
        window.addEventListener('osa_settings_updated', handleSettingsUpdate);
        return () => window.removeEventListener('osa_settings_updated', handleSettingsUpdate);
    }, []);

    const tasks = [
        { id: 'apt', name: 'Clean APT Cache', icon: Terminal, desc: 'Removes downloaded package update files stored on your system. This helps free up disk space but does not remove installed software.', warning: false, command: 'sudo apt clean' },
        { id: 'journal', name: 'Vacuum System Logs', icon: FileClock, desc: 'Deletes old system logs and keeps only recent logs. This reduces disk usage caused by accumulated log files.', warning: false, command: 'sudo journalctl --vacuum-time=3d' },
        { id: 'temp', name: 'Clear Temporary Files', icon: Trash2, desc: "Removes unused temporary files from the system's temporary directory. Some applications may recreate these files automatically.", warning: false, command: 'sudo rm -rf /tmp/*' }
    ];

    const runTask = async () => {
        if (!confirmTask) return;
        setIsLoading(true);
        setActionStatus(null);

        try {
            const data = await window.go.main.App.RunCleanupTask(confirmTask.id, password);

            if (data.success) {
                setActionStatus({ type: 'success', msg: `Task "${confirmTask.name}" completed successfully.\n${data.message}` });
            } else {
                setActionStatus({ type: 'error', msg: `Task failed: ${data.message || 'Unknown error'}` });
            }
        } catch (e) {
            setActionStatus({ type: 'error', msg: `Network error: ${String(e)}` });
        } finally {
            setIsLoading(false);
            setConfirmTask(null);
            setPassword(''); // clear memory immediately
        }
    };

    const handleCancel = () => {
        setConfirmTask(null);
        setPassword('');
    };

    return (
        <div className="h-full flex flex-col animate-in fade-in zoom-in-95 duration-500">
            <div className="flex justify-between items-end mb-6">
                <div>
                    <h2 className="text-3xl font-light tracking-wide mb-1 flex items-center gap-3">
                        System <span className="text-neon-blue font-bold">Optimization</span>
                    </h2>
                    <p className="text-text-off-white/60 text-sm tracking-wide">Safely clean caches and free up space</p>
                </div>
            </div>

            {actionStatus && (
                <div className={`mb-6 p-4 rounded-xl flex items-start gap-3 border backdrop-blur-md animate-in slide-in-from-top-4 ${actionStatus.type === 'success' ? 'bg-success/10 border-success/30 text-success' : 'bg-danger/10 border-danger/30 text-danger'}`}>
                    {actionStatus.type === 'success' ? <CheckCircle className="w-5 h-5 flex-shrink-0 mt-0.5" /> : <XCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />}
                    <div className="text-sm font-medium whitespace-pre-wrap max-h-40 overflow-y-auto w-full">{actionStatus.msg}</div>
                </div>
            )}

            {settings.secureMode && (
                <div className="mb-6 p-4 rounded-xl flex items-start gap-3 border backdrop-blur-md bg-warning/10 border-warning/30 text-warning animate-in slide-in-from-top-4">
                    <ShieldAlert className="w-5 h-5 flex-shrink-0 mt-0.5" />
                    <div className="text-sm font-medium">
                        <strong>Secure Mode is active.</strong> Potentially dangerous destructive actions are currently disabled. You can disable Secure Mode in Settings.
                    </div>
                </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {tasks.map(task => (
                    <div key={task.id} className="p-6 rounded-2xl bg-dark-card/50 border border-white/5 hover:border-neon-blue/50 hover:bg-white/5 transition-all group flex flex-col justify-between h-full relative overflow-hidden">
                        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-neon-blue/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>

                        <div className="flex-1">
                            <div className="w-12 h-12 rounded-xl bg-neon-blue/10 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                                <task.icon className="w-6 h-6 text-neon-blue" />
                            </div>
                            <h3 className="text-lg font-bold mb-2 text-white">{task.name}</h3>
                            <p className="text-sm text-text-off-white/60 leading-relaxed mb-6">{task.desc}</p>

                            <div className="mb-6">
                                <span className="text-[10px] text-white/40 uppercase tracking-widest font-bold mb-1 block">System Command</span>
                                <div className="bg-black/40 border border-white/5 rounded-lg p-2 font-mono text-xs text-neon-blue/80 overflow-x-auto select-all">
                                    {task.command}
                                </div>
                            </div>
                        </div>

                        <button
                            onClick={() => setConfirmTask(task)}
                            disabled={isLoading || settings.secureMode}
                            className={`w-full py-3 rounded-xl font-bold text-sm tracking-wide flex items-center justify-center gap-2 transition-all ${isLoading || settings.secureMode ? 'opacity-50 cursor-not-allowed bg-white/10 text-white/50' : 'bg-neon-blue/10 text-neon-blue hover:bg-neon-blue hover:text-dark-bg'}`}
                        >
                            <Zap className="w-4 h-4 fill-current" />
                            {isLoading && confirmTask?.id === task.id ? 'Running...' : 'Execute Task'}
                        </button>
                    </div>
                ))}
            </div>

            {/* Confirmation Modal */}
            {confirmTask && (
                <div className="fixed inset-0 bg-dark-bg/80 backdrop-blur-sm flex items-center justify-center z-50 animate-in fade-in duration-200">
                    <div className="bg-dark-card border border-warning/30 p-8 rounded-2xl shadow-[0_0_40px_rgba(255,184,76,0.15)] max-w-sm w-full mx-4 animate-in zoom-in-95 duration-200">
                        <div className="flex flex-col items-center text-center w-full">
                            <div className="w-16 h-16 rounded-full bg-warning/10 flex items-center justify-center mb-4">
                                <ShieldAlert className="w-8 h-8 text-warning flex-shrink-0" />
                            </div>
                            <h3 className="text-xl font-bold mb-2">Execute Cleanup?</h3>

                            <div className="w-full bg-black/40 p-3 rounded-lg border border-white/5 mb-4 mb-2 flex items-center justify-center">
                                <span className="font-mono text-xs text-neon-blue">{confirmTask.command}</span>
                            </div>

                            <p className="text-text-off-white/70 text-sm mb-4 leading-relaxed">
                                Are you sure you want to run <span className="text-white font-bold">"{confirmTask.name}"</span>?
                            </p>

                            <div className="w-full mb-6">
                                <p className="text-xs text-warning mb-2 text-left">This action requires administrator permission.</p>
                                <input
                                    type="password"
                                    value={password}
                                    onChange={e => setPassword(e.target.value)}
                                    placeholder="Enter sudo password"
                                    className="w-full px-4 py-3 bg-black/50 border border-white/10 rounded-xl text-sm focus:border-neon-blue outline-none transition-colors"
                                    autoFocus
                                    onKeyDown={e => e.key === 'Enter' && runTask()}
                                />
                            </div>

                            <div className="flex gap-3 w-full">
                                <button
                                    onClick={handleCancel}
                                    className="flex-1 px-4 py-3 rounded-xl border border-white/10 hover:bg-white/5 transition-colors font-medium text-sm text-text-off-white"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={runTask}
                                    disabled={!password || isLoading}
                                    className={`flex-1 px-4 py-3 rounded-xl transition-colors font-bold text-sm text-dark-bg shadow-[0_4px_14px_0_rgba(255,184,76,0.39)] ${!password || isLoading ? 'bg-warning/50 cursor-not-allowed text-dark-bg/50' : 'bg-warning hover:bg-warning/80'}`}
                                >
                                    Confirm
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Optimization;
