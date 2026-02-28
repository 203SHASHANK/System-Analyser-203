import React, { useEffect, useRef } from 'react';

const SectionBlock = ({ id, title, icon: Icon, children, setSectionRef }) => {
    const sectionRef = useRef(null);

    useEffect(() => {
        if (sectionRef.current && setSectionRef) {
            setSectionRef(id, sectionRef.current);
        }
    }, [id, setSectionRef]);

    return (
        <div id={id} ref={sectionRef} className="pt-20 -mt-20 mb-12 scroll-mt-24">
            <div className="flex items-center gap-3 mb-6 pb-2 border-b border-white/10">
                {Icon && (
                    <div className="p-2 rounded-lg bg-neon-blue/10 text-neon-blue shadow-[0_0_10px_rgba(102,252,241,0.2)]">
                        <Icon className="w-6 h-6" />
                    </div>
                )}
                <h2 className="text-2xl font-semibold text-text-off-white tracking-wide">{title}</h2>
            </div>
            <div className="text-text-off-white/80 space-y-6 leading-relaxed">
                {children}
            </div>
        </div>
    );
};

export default SectionBlock;
