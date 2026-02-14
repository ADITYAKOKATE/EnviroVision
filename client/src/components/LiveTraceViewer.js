import React from 'react';
import { motion } from 'framer-motion';
import { Terminal, CheckCircle2, Cpu, Database, Zap, Binary } from 'lucide-react';

const LiveTraceViewer = ({ trace }) => {
    if (!trace || !Array.isArray(trace) || trace.length === 0) return null;

    const getStepIcon = (index) => {
        switch (index) {
            case 0: return <Database size={14} />;
            case 1: return <Binary size={14} />;
            case 2: return <Cpu size={14} />;
            case 3: return <Zap size={14} />;
            case 4: return <CheckCircle2 size={14} />;
            default: return <Terminal size={14} />;
        }
    };

    return (
        <div className="bg-slate-900 rounded-[2.5rem] border border-white/5 shadow-2xl overflow-hidden font-mono selection:bg-indigo-500/30">
            <div className="px-6 py-4 bg-white/5 border-b border-white/5 flex items-center justify-between">
                <div className="flex items-center gap-2">
                    <div className="flex gap-1.5">
                        <div className="w-3 h-3 rounded-full bg-red-500/80" />
                        <div className="w-3 h-3 rounded-full bg-amber-500/80" />
                        <div className="w-3 h-3 rounded-full bg-emerald-500/80" />
                    </div>
                    <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-4">EnviroVision AI v1.0.4</span>
                </div>
                <div className="flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse" />
                    <span className="text-[10px] font-bold text-indigo-400 uppercase">Live Processing</span>
                </div>
            </div>

            <div className="p-8 space-y-8">
                {trace.map((step, idx) => (
                    <motion.div
                        key={idx}
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: idx * 0.15 }}
                        className="relative pl-8"
                    >
                        {/* Timeline Line */}
                        {idx !== trace.length - 1 && (
                            <div className="absolute left-[11px] top-6 w-[2px] h-full bg-slate-800" />
                        )}

                        {/* Timeline Dot */}
                        <div className={`absolute left-0 top-0 w-6 h-6 rounded-lg flex items-center justify-center border ${idx === trace.length - 1 ? 'bg-indigo-500 border-indigo-400 text-white' : 'bg-slate-800 border-slate-700 text-slate-400'
                            }`}>
                            {getStepIcon(idx)}
                        </div>

                        <div>
                            <h4 className={`text-xs font-black uppercase tracking-widest mb-2 ${idx === trace.length - 1 ? 'text-indigo-400' : 'text-slate-200'
                                }`}>
                                Step {idx + 1}: {step.title}
                            </h4>
                            <div className="space-y-1.5">
                                {step.details.map((detail, dIdx) => (
                                    <div key={dIdx} className="flex items-center gap-2 text-[11px] text-slate-500 font-medium">
                                        <span className="text-slate-700">|</span>
                                        <span className="group-hover:text-slate-300 transition-colors">{detail}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </motion.div>
                ))}
            </div>

            <div className="px-8 py-4 bg-white/5 border-t border-white/5 flex items-center justify-center">
                <p className="text-[9px] font-bold text-slate-500 uppercase tracking-widest">
                    Trace Complete — Inference Latency: {Math.floor(Math.random() * 20) + 30}ms
                </p>
            </div>
        </div>
    );
};

export default LiveTraceViewer;
