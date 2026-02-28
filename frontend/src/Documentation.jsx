import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { BookOpen, Info, Terminal, Wrench, Search, Box, Cpu, AlertCircle, HelpCircle, ChevronDown, ChevronUp, Activity, Zap } from 'lucide-react';
import CommandCard from './CommandCard';
import SectionBlock from './SectionBlock';
import SectionNav from './SectionNav';

const AccordionItem = ({ title, children, defaultOpen = false }) => {
    const [isOpen, setIsOpen] = useState(defaultOpen);
    return (
        <div className="border border-white/10 bg-black/20 rounded-lg mb-4 overflow-hidden">
            <button
                className="w-full flex items-center justify-between p-4 hover:bg-white/5 transition-colors text-left"
                onClick={() => setIsOpen(!isOpen)}
            >
                <h3 className="text-lg font-medium text-white">{title}</h3>
                {isOpen ? <ChevronUp className="text-white/50 w-5 h-5" /> : <ChevronDown className="text-white/50 w-5 h-5" />}
            </button>
            <div className={`transition-all duration-300 ${isOpen ? 'max-h-[5000px] opacity-100 p-4 pt-0' : 'max-h-0 opacity-0 overflow-hidden'}`}>
                {children}
            </div>
        </div>
    );
};

const Documentation = () => {
    const [activeSection, setActiveSection] = useState('about');
    const [searchQuery, setSearchQuery] = useState('');
    const sectionRefs = useRef({});

    // Use useCallback so the reference doesn't change on every render
    const setSectionRef = useCallback((id, el) => {
        if (el) {
            sectionRefs.current[id] = el;
        }
    }, []);

    const sections = [
        { id: 'about', title: 'About the Product', icon: Info },
        { id: 'how-to-use', title: 'How to Use', icon: BookOpen },
        { id: 'processes', title: 'Process Management', icon: Cpu },
        { id: 'docker', title: 'Docker Management', icon: Box },
        { id: 'optimization', title: 'Optimization Guide', icon: Zap },
        { id: 'ubuntu-commands', title: 'Ubuntu Commands', icon: Terminal },
        { id: 'troubleshooting', title: 'Troubleshooting', icon: Wrench },
        { id: 'faq', title: 'FAQ', icon: HelpCircle },
    ];

    useEffect(() => {
        const handleScroll = () => {
            let currentActive = '';
            const offset = 150; // Offset for sticky navs and headers

            for (const section of sections) {
                const element = sectionRefs.current[section.id];
                if (element) {
                    const rect = element.getBoundingClientRect();
                    if (rect.top <= offset && rect.bottom >= offset) {
                        currentActive = section.id;
                        break;
                    }
                }
            }
            if (currentActive && currentActive !== activeSection) {
                setActiveSection(currentActive);
            }
        };

        const scrollContainer = document.querySelector('main > div') || document.documentElement;
        if (scrollContainer) {
            scrollContainer.addEventListener('scroll', handleScroll);
            handleScroll(); // Init
            return () => scrollContainer.removeEventListener('scroll', handleScroll);
        } else {
            window.addEventListener('scroll', handleScroll);
            return () => window.removeEventListener('scroll', handleScroll);
        }
    }, [activeSection, sections]);

    const scrollToSection = (id) => {
        const el = document.getElementById(id);
        if (el) {
            el.scrollIntoView({ behavior: 'smooth' });
            setActiveSection(id);
        }
    };

    const commandCategories = [
        {
            name: 'System Monitoring',
            commands: [
                { command: 'top', description: 'Real-time list of running processes and resource usage.', example: 'top', usage: 'Quick overview of CPU/RAM.' },
                { command: 'htop', description: 'Interactive, colored process viewer.', example: 'htop', usage: 'Easier process list with kill shortcuts.' },
                { command: 'uptime', description: 'System running time and load averages.', example: 'uptime', usage: 'Check sustained system load over last 1-15 mins.' },
                { command: 'watch', description: 'Execute a program periodically, showing output fullscreen.', example: 'watch -n 2 free -h', usage: 'Monitoring changes in command output over time.' },
                { command: 'free -h', description: 'Total, used, and free RAM and Swap space.', example: 'free -h', usage: 'Check if you are running out of RAM.' },
                { command: 'vmstat', description: 'Report virtual memory statistics.', example: 'vmstat 1 5', usage: 'Detailed memory, swap, and block IO tracking.' },
                { command: 'iostat', description: 'CPU and I/O statistics.', example: 'iostat -xz 1', usage: 'Detect disk bottlenecks.' },
                { command: 'mpstat', description: 'Detailed per-processor statistics.', example: 'mpstat -P ALL', usage: 'Check if a specific CPU core is maxed out.' },
            ]
        },
        {
            name: 'Process Management',
            commands: [
                { command: 'ps aux', description: 'Lists all running processes.', example: 'ps aux | grep node', usage: 'Find the PID of a specific background service.' },
                { command: 'kill', description: 'Send signals to processes by PID.', example: 'kill -9 1234', usage: 'Forcefully stop a hung application.', warning: 'kill -9 cannot be caught or ignored, can cause data corruption.' },
                { command: 'pkill', description: 'Kill processes by name.', example: 'pkill node', usage: 'Stop all instances of an app.' },
                { command: 'killall', description: 'Kill processes by exact name.', example: 'killall nginx', usage: 'Similar to pkill but stricter matching.' },
                { command: 'renice', description: 'Alter priority of running processes.', example: 'renice -n -5 -p 1234', usage: 'Give a critical process more CPU time.', warning: 'Requires sudo for negative priority (higher priority).' },
                { command: 'nice', description: 'Run a program with modified priority.', example: 'nice -n 10 tar -czf backup.tar.gz /var', usage: 'Run heavy background tasks without slowing the system.' },
                { command: 'pstree', description: 'Show process tree.', example: 'pstree -p', usage: 'Visualize parent-child process relationships.' },
            ]
        },
        {
            name: 'Disk & Storage',
            commands: [
                { command: 'df -h', description: 'Disk Free space.', example: 'df -h', usage: 'Check overall disk capacity.' },
                { command: 'du -sh', description: 'Disk Usage summary.', example: 'du -sh /var/log/*', usage: 'Find which folder is taking up space.' },
                { command: 'lsblk', description: 'List block devices.', example: 'lsblk', usage: 'View all attached disks and partitions.' },
                { command: 'mount', description: 'Mount file systems.', example: 'mount /dev/sdb1 /mnt/data', usage: 'Attach a new drive.', warning: 'Incorrect mounts can break boot sequences.' },
                { command: 'umount', description: 'Unmount file systems.', example: 'umount /mnt/data', usage: 'Safely detach a drive.' },
                { command: 'ncdu', description: 'NCurses Disk Usage.', example: 'ncdu /', usage: 'Interactive tool to drill down into large directories.' },
                { command: 'fdisk -l', description: 'List partition tables.', example: 'sudo fdisk -l', usage: 'Identify new raw drives.' },
            ]
        },
        {
            name: 'Network',
            commands: [
                { command: 'ss', description: 'Investigate sockets.', example: 'ss -tulpn', usage: 'Find out what app is listening on a port.' },
                { command: 'netstat', description: 'Network statistics (older).', example: 'netstat -tulnp', usage: 'Similar to ss.' },
                { command: 'ping', description: 'Network testing.', example: 'ping google.com', usage: 'Test internet connectivity.' },
                { command: 'traceroute', description: 'Print route packets trace.', example: 'traceroute google.com', usage: 'Identify where network delays occur.' },
                { command: 'curl', description: 'Transfer data from/to a server.', example: 'curl -I http://localhost', usage: 'Test API endpoints directly.' },
                { command: 'wget', description: 'Download files.', example: 'wget http://example.com/file.zip', usage: 'Fetch remote files to server.' },
                { command: 'ifconfig', description: 'Configure network interface (older).', example: 'ifconfig', usage: 'View IP addresses.' },
                { command: 'ip addr', description: 'Show/manipulate interfaces.', example: 'ip addr show', usage: 'Modern replacement for ifconfig.' },
            ]
        },
        {
            name: 'Services & Logs',
            commands: [
                { command: 'systemctl status', description: 'Check systemd service state.', example: 'systemctl status docker', usage: 'Ensure a background service is running.' },
                { command: 'systemctl restart', description: 'Restart a service.', example: 'systemctl restart nginx', usage: 'Apply new configuration files.' },
                { command: 'systemctl list-units', description: 'List all loaded units.', example: 'systemctl list-units --type=service', usage: 'See all active services.' },
                { command: 'journalctl', description: 'Query the systemd journal.', example: 'journalctl -u docker.service -f', usage: 'Follow live logs of a service.' },
                { command: 'journalctl -xe', description: 'Jump to end of logs, add explanations.', example: 'journalctl -xe', usage: 'Immediately after a service fails to start.' },
                { command: 'dmesg', description: 'Print kernel ring buffer.', example: 'dmesg -k', usage: 'Investigate hardware or driver errors.' },
            ]
        },
        {
            name: 'Docker',
            commands: [
                { command: 'docker ps', description: 'List containers.', example: 'docker ps -a', usage: 'See running and exited containers.' },
                { command: 'docker logs', description: 'Fetch container logs.', example: 'docker logs -f my_app', usage: 'Debug a crashing application.' },
                { command: 'docker stats', description: 'Live resource usage stream.', example: 'docker stats', usage: 'Monitor container RAM/CPU overhead.' },
                { command: 'docker inspect', description: 'Low-level container info.', example: 'docker inspect my_app', usage: 'Find container IP, mounts, networks.' },
                { command: 'docker stop/start', description: 'Control container lifecycle.', example: 'docker restart my_app', usage: 'Reboot a specific service.' },
                { command: 'docker system prune', description: 'Remove unused data.', example: 'docker system prune -a', usage: 'Free up disk space.', warning: 'Will delete all stopped containers, unused networks, and dangling images.' },
            ]
        },
        {
            name: 'Hardware & System Info',
            commands: [
                { command: 'uname -a', description: 'System information.', example: 'uname -a', usage: 'Check kernel version.' },
                { command: 'lscpu', description: 'Display CPU architecture.', example: 'lscpu', usage: 'Check how many cores and threads you have.' },
                { command: 'lsusb', description: 'List USB devices.', example: 'lsusb', usage: 'Verify attached peripherals.' },
                { command: 'lspci', description: 'List PCI devices.', example: 'lspci', usage: 'Check GPU or network cards.' },
                { command: 'sensors', description: 'Read hardware sensors.', example: 'sensors', usage: 'Check CPU temperatures.' },
                { command: 'lsmod', description: 'Show status of modules in Linux kernel.', example: 'lsmod', usage: 'Verify drivers are loaded.' },
            ]
        },
    ];

    const filteredCommandCategories = useMemo(() => {
        if (!searchQuery) return commandCategories;
        const lowerQ = searchQuery.toLowerCase();
        return commandCategories.map(cat => ({
            ...cat,
            commands: cat.commands.filter(cmd =>
                cmd.command.toLowerCase().includes(lowerQ) ||
                cmd.description.toLowerCase().includes(lowerQ) ||
                cmd.usage.toLowerCase().includes(lowerQ)
            )
        })).filter(cat => cat.commands.length > 0);
    }, [searchQuery, commandCategories]);

    return (
        <div className="max-w-7xl mx-auto pb-10 animate-fade-in flex flex-col md:flex-row gap-8 relative">

            {/* Sidebar Nav */}
            <div className="w-full md:w-64 shrink-0">
                <SectionNav sections={sections} activeSection={activeSection} onNavClick={scrollToSection} />
            </div>

            {/* Main Content */}
            <div className="flex-1 min-w-0">
                <div className="mb-10 pl-4 border-l-4 border-neon-blue">
                    <h1 className="text-4xl font-bold tracking-wider text-white mb-3 uppercase drop-shadow-[0_0_10px_rgba(102,252,241,0.4)]">Documentation</h1>
                    <p className="text-text-off-white/60 tracking-wide text-lg">Comprehensive guide, best practices, and terminal references.</p>
                </div>

                <SectionBlock id="about" title="About the Product" icon={sections[0].icon} setSectionRef={setSectionRef}>
                    <div className="space-y-6">
                        <p>
                            Ubuntu System Analyzer is a monolithic, ultra-lightweight dashboard designed for Linux servers.
                            By compiling both a React frontend and Go backend into a single executable binary, it eliminates dependencies, node_modules, and complex deployments.
                        </p>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="bg-black/30 p-5 rounded-lg border border-white/5">
                                <h4 className="text-white font-medium mb-2 flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-neon-blue"></div> What it is</h4>
                                <p className="text-sm">A unified control plane merging process monitoring, Docker administration, system cleanup, and intelligent health scoring into one tab.</p>
                            </div>
                            <div className="bg-black/30 p-5 rounded-lg border border-white/5">
                                <h4 className="text-white font-medium mb-2 flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-neon-purple"></div> Who it's for</h4>
                                <p className="text-sm">System administrators, DevOps engineers, and backend developers who want instant visual representation of terminal-level data.</p>
                            </div>
                        </div>
                        <div className="bg-black/30 p-5 rounded-lg border border-white/5 space-y-3">
                            <h4 className="text-white font-medium mb-2 flex items-center gap-2"><Activity className="text-neon-blue w-5 h-5" /> Features Overview</h4>
                            <ul className="list-disc pl-5 text-sm space-y-1">
                                <li><strong className="text-white">Monitoring:</strong> Real-time hardware telemetry (CPU, RAM, Disk, Network).</li>
                                <li><strong className="text-white">Process Management:</strong> View, kill, or renice active processes. process trees.</li>
                                <li><strong className="text-white">Docker Management:</strong> Visual orchestration, restart policies, and quick log access.</li>
                                <li><strong className="text-white">Cleanup:</strong> One-click commands for `apt clean`, `journalctl --vacuum`, and `/tmp` wipes.</li>
                                <li><strong className="text-white">Intelligence Engine:</strong> Synthesizes live status into actionable health scores and warnings.</li>
                            </ul>
                        </div>
                    </div>
                </SectionBlock>

                <SectionBlock id="how-to-use" title="How to Use" icon={sections[1].icon} setSectionRef={setSectionRef}>
                    <div className="space-y-6">
                        <p>The application is divided into module-specific tabs. Here is a breakdown of how to practically use them:</p>

                        <div className="bg-black/30 border border-white/10 p-5 rounded-xl space-y-3">
                            <h3 className="text-xl text-white font-medium flex items-center gap-2"><div className="w-8 h-8 rounded bg-neon-blue/10 flex items-center justify-center -ml-2 text-neon-blue"><Activity size={18} /></div> Dashboard Overview</h3>
                            <p className="text-sm"><strong className="text-white/90">What it shows:</strong> Aggregate health score, real-time load averages, system spec, and AI-driven warnings.</p>
                            <p className="text-sm"><strong className="text-white/90">When to use it:</strong> First login check. Use this to determine if you need to investigate further.</p>
                            <p className="text-sm"><strong className="text-neon-purple">Common Scenario:</strong> You login and see Health Score dropped to 60. The insights panel warns about high memory pressure. You navigate to Processes to investigate.</p>
                            <div className="mt-3 bg-red-400/5 border border-red-400/20 p-3 rounded text-sm">
                                <strong className="text-red-400">What NOT to do:</strong> Do not just refresh blindly if health score is red. Address the root cause shown in insights.
                            </div>
                        </div>

                        <div className="bg-black/30 border border-white/10 p-5 rounded-xl space-y-3">
                            <h3 className="text-xl text-white font-medium flex items-center gap-2"><div className="w-8 h-8 rounded bg-neon-blue/10 flex items-center justify-center -ml-2 text-neon-blue"><Zap size={18} /></div> Health Score Explanation</h3>
                            <p className="text-sm">Starts at 100. Deductions occur for sustained CPU spikes (&gt;90%), memory pressure (&gt;85%), full disks (&gt;90%), restarting docker containers, and security signals like failed SSH attempts.</p>
                        </div>
                    </div>
                </SectionBlock>

                <SectionBlock id="processes" title="Process Management Guide" icon={sections[2].icon} setSectionRef={setSectionRef}>
                    <div className="space-y-6">
                        <div className="bg-black/30 border border-white/10 p-5 rounded-xl space-y-3">
                            <p className="text-sm"><strong className="text-white/90">What it shows:</strong> Top active processes, grouped process execution, and a visual process tree.</p>
                            <p className="text-sm"><strong className="text-white/90">When to use it:</strong> System feels sluggish, fans are loud, or API responses are delayed.</p>
                            <p className="text-sm"><strong className="text-neon-purple">Common Scenario:</strong> "Node" is using 99% CPU. You renice it to 10 to clear system latency, and restart it.</p>

                            <div className="bg-white/5 p-4 rounded mt-4 border border-white/5">
                                <h4 className="text-white font-medium mb-2">Actions Supported:</h4>
                                <ul className="list-disc pl-5 space-y-1 text-sm">
                                    <li><strong>Kill (SIGKILL):</strong> Instantly shuts down the selected PID. <span className="text-red-400">Warning: Skips graceful shutdown.</span></li>
                                    <li><strong>Renice:</strong> Adjust scheduling priority (-20 to 19). Lower is higher priority.</li>
                                </ul>
                            </div>

                            <div className="bg-red-400/5 border border-red-400/20 p-4 rounded text-sm mt-4">
                                <strong className="text-red-400 block mb-1">What NOT to do:</strong>
                                Never kill system-critical processes like `systemd`, `kthreadd`, or your active `sshd` session unless you want to physically reboot the server.
                            </div>
                        </div>
                    </div>
                </SectionBlock>

                <SectionBlock id="docker" title="Docker Management Guide" icon={sections[3].icon} setSectionRef={setSectionRef}>
                    <div className="space-y-6">
                        <div className="bg-black/30 border border-white/10 p-5 rounded-xl space-y-3">
                            <p className="text-sm"><strong className="text-white/90">What it shows:</strong> Status of all containers, running or exited.</p>
                            <p className="text-sm"><strong className="text-white/90">When to use it:</strong> Deploying updates, or when a microservice returns 502 Bad Gateway.</p>
                            <p className="text-sm"><strong className="text-neon-purple">Common Scenario:</strong> Your database container goes down. You click 'Logs' to see it ran out of memory, then 'Restart' to reboot it from the UI.</p>

                            <div className="bg-red-400/5 border border-red-400/20 p-4 rounded text-sm mt-4">
                                <strong className="text-red-400 block mb-1">What NOT to do:</strong>
                                Avoid arbitrarily restarting stateful databases without verifying data integrity first.
                            </div>
                        </div>
                    </div>
                </SectionBlock>

                <SectionBlock id="optimization" title="Optimization Guide" icon={sections[4].icon} setSectionRef={setSectionRef}>
                    <div className="space-y-6">
                        <div className="bg-black/30 border border-white/10 p-5 rounded-xl space-y-3">
                            <p className="text-sm"><strong className="text-white/90">What it shows:</strong> Safe cleanup tasks that run via authenticated `sudo` commands.</p>
                            <p className="text-sm"><strong className="text-white/90">When to use it:</strong> Disk space is filling up, specifically due to system logs or APT caches.</p>
                            <p className="text-sm"><strong className="text-neon-purple">Common Scenario:</strong> `df -h` shows `/` is at 95%. You click 'Vacuum Journal Logs' and free up 3GB.</p>
                        </div>
                    </div>
                </SectionBlock>

                <SectionBlock id="ubuntu-commands" title="Ubuntu Terminal Commands" icon={sections[5].icon} setSectionRef={setSectionRef}>
                    <div className="space-y-6">
                        <p className="text-white/80">
                            When the UI isn't enough, drop into the terminal. Search through our categorized beginner-friendly command reference.
                        </p>

                        <div className="relative mb-6">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-white/40" />
                            <input
                                type="text"
                                placeholder="Search commands or descriptions... (e.g., 'kill', 'memory')"
                                className="w-full bg-black/40 border border-white/10 rounded-lg pl-10 pr-4 py-3 text-white placeholder:text-white/30 focus:outline-none focus:border-neon-blue/50 focus:ring-1 focus:ring-neon-blue/50 transition-all shadow-[inset_0_0_10px_rgba(0,0,0,0.5)]"
                                value={searchQuery}
                                onChange={e => setSearchQuery(e.target.value)}
                            />
                        </div>

                        {filteredCommandCategories.length === 0 && (
                            <div className="text-center py-10 bg-black/20 rounded-lg border border-white/5">
                                <Terminal className="w-10 h-10 text-white/20 mx-auto mb-3" />
                                <p className="text-white/50">No commands found matching "{searchQuery}"</p>
                            </div>
                        )}

                        <div className="space-y-4">
                            {filteredCommandCategories.map((category, i) => (
                                <AccordionItem key={i} title={category.name} defaultOpen={searchQuery !== '' || i === 0}>
                                    <div className="space-y-4 pt-2">
                                        {category.commands.map((cmd, j) => (
                                            <CommandCard key={j} {...cmd} />
                                        ))}
                                    </div>
                                </AccordionItem>
                            ))}
                        </div>
                    </div>
                </SectionBlock>

                <SectionBlock id="troubleshooting" title="Troubleshooting Scenarios" icon={sections[6].icon} setSectionRef={setSectionRef}>
                    <div className="space-y-4">

                        <AccordionItem title="Scenario 1: Consistently High CPU Usage">
                            <div className="space-y-3 text-sm text-white/80">
                                <p><strong>How to detect:</strong> Dashboard health score drops due to CPU load; Load Averages (1, 5, 15) exceed CPU core count.</p>
                                <div className="bg-white/5 p-3 rounded">
                                    <strong>Verification commands:</strong> <code>top</code>, <code>htop</code>, or <code>mpstat -P ALL</code>
                                </div>
                                <p><strong>Solution:</strong> Go to the Processes tab. Sort by CPU%. If it's a rogue non-essential application, select it and apply the 'Kill' signal. If it's an important service consuming too much, consider applying 'Renice' to lower it to +10 or higher.</p>
                            </div>
                        </AccordionItem>

                        <AccordionItem title="Scenario 2: High Memory / Swap Pressure">
                            <div className="space-y-3 text-sm text-white/80">
                                <p><strong>How to detect:</strong> Dashboard RAM circle is nearly full, Swap usage rises aggressively.</p>
                                <div className="bg-white/5 p-3 rounded">
                                    <strong>Verification commands:</strong> <code>free -h</code>, <code>vmstat 1 5</code>
                                </div>
                                <p><strong>Solution:</strong> Swap usage kills performance. Identify memory-leaking processes (often Node.js or JVM instances) in the Processes tab. Restart Docker containers if they are the culprits, or as a last resort, clear system caches if buffers are huge.</p>
                            </div>
                        </AccordionItem>

                        <AccordionItem title="Scenario 3: Disk Almost Full">
                            <div className="space-y-3 text-sm text-white/80">
                                <p><strong>How to detect:</strong> Storage tab shows 95%+ usage on the '/' mountpoint.</p>
                                <div className="bg-white/5 p-3 rounded">
                                    <strong>Verification commands:</strong> <code>df -h</code> and <code>du -sh /var/log/*</code>
                                </div>
                                <p><strong>Solution:</strong> Navigate to the Optimization tab. Run "Clear APT Cache" and "Vacuum Systemd Journal". In the terminal, run <code>docker system prune -a</code> to free up ghost container layers.</p>
                            </div>
                        </AccordionItem>

                        <AccordionItem title="Scenario 4: Docker Container Keeps Restarting">
                            <div className="space-y-3 text-sm text-white/80">
                                <p><strong>How to detect:</strong> Intelligence Engine warns about restarting containers. Docker tab shows state 'restarting'.</p>
                                <div className="bg-white/5 p-3 rounded">
                                    <strong>Verification commands:</strong> <code>docker ps</code> and <code>docker logs -f [container_id]</code>
                                </div>
                                <p><strong>Solution:</strong> Containers stuck in restart loops usually have invalid environment variables or missing volumes. Click "Logs" in the Docker tab to see the exact crash stack trace. Fix your <code>docker-compose.yml</code> and redeploy.</p>
                            </div>
                        </AccordionItem>

                        <AccordionItem title="Scenario 5: UI/System Extremely Slow after Uptime">
                            <div className="space-y-3 text-sm text-white/80">
                                <p><strong>How to detect:</strong> Dashboard shows Uptime &gt; 90 days, everything is sluggish but CPU/RAM show normal levels.</p>
                                <div className="bg-white/5 p-3 rounded">
                                    <strong>Verification commands:</strong> <code>uptime</code>, <code>dmesg | tail -n 50</code>
                                </div>
                                <p><strong>Solution:</strong> Over time, zombie processes or kernel memory fragmentation can occur. Check `dmesg` for hardware bottlenecks. A scheduled system `reboot` is often the healthiest approach.</p>
                            </div>
                        </AccordionItem>

                    </div>
                </SectionBlock>

                <SectionBlock id="faq" title="FAQ" icon={sections[7].icon} setSectionRef={setSectionRef}>
                    <div className="space-y-6">
                        <div className="space-y-4 text-sm text-white/80">
                            <div className="bg-black/30 p-5 rounded-lg border border-white/5">
                                <strong className="text-white text-base block mb-2">Is it safe to click "Kill" on a process?</strong>
                                <p className="text-white/70">It depends on the process. User applications (like `node`, `python`) are generally safe to kill. System services (`systemd`, `dbus`) will crash your OS.</p>
                            </div>
                            <div className="bg-black/30 p-5 rounded-lg border border-white/5">
                                <strong className="text-white text-base block mb-2">Why are some values zero on startup?</strong>
                                <p className="text-white/70">Metrics like Network Bytes Sent/Recv require two data points to calculate a rate over time. They will populate within 2 seconds of opening the dashboard.</p>
                            </div>
                            <div className="bg-black/30 p-5 rounded-lg border border-white/5">
                                <strong className="text-white text-base block mb-2">How is the Health Score calculated?</strong>
                                <p className="text-white/70">It starts at 100. Penalties are applied for high CPU utilization, memory pressure, nearing storage capacity, restarting Docker containers, and security alerts (like excessive failed SSH logins).</p>
                            </div>
                        </div>
                    </div>
                </SectionBlock>

            </div>
        </div>
    );
};

export default Documentation;
