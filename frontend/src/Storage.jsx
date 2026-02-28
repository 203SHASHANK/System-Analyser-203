import React, { useEffect, useState } from 'react';
import { HardDrive, Server } from 'lucide-react';

const Storage = () => {
    const [sysStats, setSysStats] = useState(null);

    useEffect(() => {
        window.go.main.App.GetSystemStats()
            .then(setSysStats)
            .catch(console.error);
    }, []);

    if (!sysStats || !sysStats.partitions) {
        return (
            <div className="h-full flex items-center justify-center opacity-50">
                <HardDrive className="w-12 h-12 animate-pulse mr-4 text-neon-blue" />
                <span className="text-xl tracking-widest uppercase">Scanning Partitions...</span>
            </div>
        );
    }

    const formatBytes = (bytes) => (bytes / 1024 / 1024 / 1024).toFixed(1) + ' GB';

    return (
        <div className="h-full flex flex-col animate-in fade-in duration-500">
            <h2 className="text-3xl font-light tracking-wide mb-6 flex items-center gap-3">
                Storage <span className="text-neon-blue font-bold">Drives</span>
            </h2>

            <div className="flex-1 overflow-y-auto space-y-4 pr-2">
                {sysStats.partitions.map((p, i) => (
                    <div key={i} className="glass-panel p-6">
                        <div className="flex justify-between items-start mb-4">
                            <div className="flex items-center gap-4">
                                <div className="w-12 h-12 rounded-xl bg-neon-blue/10 flex items-center justify-center shadow-[0_0_15px_rgba(102,252,241,0.1)]">
                                    <Server className="w-6 h-6 text-neon-blue" />
                                </div>
                                <div>
                                    <h3 className="font-bold text-lg">{p.mountpoint}</h3>
                                    <p className="text-xs text-text-off-white/60 font-mono mt-1">{p.device} &bull; {p.fstype}</p>
                                </div>
                            </div>
                            <div className="text-right">
                                <div className="text-2xl font-light tracking-wider neon-text">
                                    {p.used_percent.toFixed(1)}%
                                </div>
                                <div className="text-xs text-text-off-white/50 mt-1">
                                    {formatBytes(p.used)} / {formatBytes(p.total)}
                                </div>
                            </div>
                        </div>

                        <div className="w-full bg-dark-bg h-3 rounded-full overflow-hidden shadow-inner border border-white/5">
                            <div
                                className={`h-full transition-all duration-1000 ease-out rounded-full ${p.used_percent > 90 ? 'bg-danger shadow-[0_0_10px_rgba(255,76,76,0.5)]' : p.used_percent > 75 ? 'bg-warning shadow-[0_0_10px_rgba(251,192,45,0.5)]' : 'bg-neon-blue shadow-[0_0_10px_rgba(102,252,241,0.5)]'}`}
                                style={{ width: `${p.used_percent}%` }}
                            />
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};

export default Storage;
