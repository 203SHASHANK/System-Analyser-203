import React, { useEffect, useState } from 'react';
import { Wifi, Activity, ArrowUp, ArrowDown } from 'lucide-react';
import { AreaChart, Area, XAxis, Tooltip, ResponsiveContainer } from 'recharts';

const NetworkView = () => {
    const [netData, setNetData] = useState({ recv: 0, sent: 0 });
    const [history, setHistory] = useState([]);

    useEffect(() => {
        const int = setInterval(async () => {
            try {
                const res = await window.go.main.App.GetNetworkStats();
                const recvMs = (res.bytes_recv / 1024 / 1024).toFixed(2);
                const sentMs = (res.bytes_sent / 1024 / 1024).toFixed(2);

                setNetData({ recv: recvMs, sent: sentMs });
                setHistory(prev => {
                    const next = [...prev, { time: new Date().toLocaleTimeString(), down: parseFloat(recvMs), up: parseFloat(sentMs) }];
                    if (next.length > 20) next.shift();
                    return next;
                });
            } catch (e) { console.error(e) }
        }, 1000);
        return () => clearInterval(int);
    }, []);

    return (
        <div className="h-full flex flex-col animate-in fade-in zoom-in-95 duration-500 space-y-6">
            <h2 className="text-3xl font-light tracking-wide flex items-center gap-3">
                Network <span className="text-neon-blue font-bold">Activity</span>
            </h2>

            <div className="grid grid-cols-2 gap-6">
                <div className="glass-panel p-6 flex items-center justify-between border-b-2 border-b-success/50">
                    <div className="flex items-center gap-4">
                        <div className="p-3 bg-success/10 rounded-full text-success animate-bounce">
                            <ArrowDown className="w-8 h-8" />
                        </div>
                        <div>
                            <div className="text-sm text-text-off-white/60 tracking-widest uppercase">Download</div>
                            <div className="text-3xl font-bold mt-1 text-success">{netData.recv} <span className="text-sm text-success/70">MB/s</span></div>
                        </div>
                    </div>
                </div>

                <div className="glass-panel p-6 flex items-center justify-between border-b-2 border-b-neon-blue/50">
                    <div className="flex items-center gap-4">
                        <div className="p-3 bg-neon-blue/10 rounded-full text-neon-blue animate-bounce" style={{ animationDelay: '0.2s' }}>
                            <ArrowUp className="w-8 h-8" />
                        </div>
                        <div>
                            <div className="text-sm text-text-off-white/60 tracking-widest uppercase">Upload</div>
                            <div className="text-3xl font-bold mt-1 text-neon-blue">{netData.sent} <span className="text-sm text-neon-blue/70">MB/s</span></div>
                        </div>
                    </div>
                </div>
            </div>

            <div className="flex-1 glass-panel p-6 relative overflow-hidden">
                <h3 className="text-sm tracking-widest uppercase text-text-off-white/50 mb-6 absolute top-6 left-6 z-10">Live Bandwidth Monitor</h3>
                <div className="absolute inset-0 pt-16">
                    <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={history} margin={{ top: 0, right: 0, left: 0, bottom: 0 }}>
                            <defs>
                                <linearGradient id="downColor" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#4cd137" stopOpacity={0.4} />
                                    <stop offset="95%" stopColor="#4cd137" stopOpacity={0} />
                                </linearGradient>
                                <linearGradient id="upColor" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="var(--accent-color)" stopOpacity={0.4} />
                                    <stop offset="95%" stopColor="var(--accent-color)" stopOpacity={0} />
                                </linearGradient>
                            </defs>
                            <Tooltip cursor={{ stroke: 'var(--text-color)', strokeOpacity: 0.5, strokeWidth: 1, strokeDasharray: '5 5' }} contentStyle={{ backgroundColor: 'var(--card-color)', border: 'none', borderRadius: '12px', color: 'var(--text-color)', boxShadow: '0 0 20px rgba(0,0,0,0.5)' }} />
                            <Area type="monotone" dataKey="down" name="Download" stroke="#4cd137" strokeWidth={3} fill="url(#downColor)" animationDuration={300} />
                            <Area type="monotone" dataKey="up" name="Upload" stroke="var(--accent-color)" strokeWidth={3} fill="url(#upColor)" animationDuration={300} />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>
            </div>
        </div>
    );
};

export default NetworkView;
