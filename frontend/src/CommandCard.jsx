import React, { useState } from 'react';
import { Copy, Check, AlertTriangle } from 'lucide-react';

const CommandCard = ({ command, description, example, usage, warning }) => {
    const [copied, setCopied] = useState(false);

    const handleCopy = () => {
        navigator.clipboard.writeText(example || command);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    return (
        <div className="bg-black/30 border border-white/5 rounded-lg p-5 hover:border-neon-blue/40 hover:shadow-[0_0_15px_rgba(102,252,241,0.05)] transition-all duration-300">
            <div className="flex flex-col md:flex-row md:items-start gap-4">
                <div className="md:w-1/3 flex flex-col gap-2">
                    <div className="flex items-center justify-between bg-neon-blue/10 rounded-md border border-neon-blue/20 px-3 py-2 shadow-[0_0_10px_rgba(102,252,241,0.05)]">
                        <code className="text-neon-blue font-mono text-sm block break-all font-semibold">
                            {command}
                        </code>
                        <button
                            onClick={handleCopy}
                            className="text-neon-blue/70 hover:text-neon-blue transition-colors outline-none focus:outline-none ml-2 shrink-0"
                            title="Copy example"
                        >
                            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                        </button>
                    </div>
                    {warning && (
                        <div className="flex items-start gap-1.5 text-xs text-red-400 bg-red-400/10 p-2 rounded-md border border-red-400/20 mt-2">
                            <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                            <span>{warning}</span>
                        </div>
                    )}
                </div>
                <div className="md:w-2/3 space-y-3">
                    <p className="text-white font-medium text-base tracking-wide">{description}</p>
                    <div className="space-y-1.5 text-sm bg-white/5 p-3 rounded-md border border-white/5">
                        <p className="flex items-start">
                            <span className="text-white/50 w-24 shrink-0 mt-0.5">Example:</span>
                            <span className="text-neon-purple font-mono break-all">{example}</span>
                        </p>
                        <p className="flex items-start">
                            <span className="text-white/50 w-24 shrink-0 mt-0.5">When to use:</span>
                            <span className="text-white/80 leading-snug">{usage}</span>
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default CommandCard;
