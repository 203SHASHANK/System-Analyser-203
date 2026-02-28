import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';

const SectionNav = ({ sections, activeSection, onNavClick }) => {
    const [isOpen, setIsOpen] = useState(false);

    const handleClick = (id) => {
        onNavClick(id);
        setIsOpen(false);
    };

    return (
        <div className="sticky top-8 z-10 w-full md:w-64">
            <div className="md:hidden mb-4">
                <button
                    onClick={() => setIsOpen(!isOpen)}
                    className="w-full flex items-center justify-between bg-black/40 border border-white/10 rounded-lg px-4 py-3 text-white/80 hover:text-white transition-colors"
                >
                    <span className="font-medium tracking-wide">Documentation Menu</span>
                    {isOpen ? <X className="w-5 h-5 text-neon-blue" /> : <Menu className="w-5 h-5 text-neon-blue" />}
                </button>
            </div>

            <nav className={`${isOpen ? 'block' : 'hidden'} md:block bg-black/20 border border-white/5 rounded-xl p-4 backdrop-blur-md overflow-y-auto max-h-[calc(100vh-6rem)] shadow-[0_0_15px_rgba(0,0,0,0.5)]`}>
                <ul className="space-y-1.5">
                    {sections.map((sec) => (
                        <li key={sec.id}>
                            <button
                                onClick={() => handleClick(sec.id)}
                                className={`w-full text-left px-3 py-2.5 rounded-lg text-sm transition-all duration-300 ${activeSection === sec.id
                                        ? 'bg-neon-blue/15 text-neon-blue font-medium border-l-2 border-neon-blue shadow-[inset_0_0_10px_rgba(102,252,241,0.05)] pl-4'
                                        : 'text-white/60 hover:text-white hover:bg-white/5 border-l-2 border-transparent hover:border-white/20'
                                    }`}
                            >
                                {sec.title}
                            </button>
                        </li>
                    ))}
                </ul>
            </nav>
        </div>
    );
};

export default SectionNav;
