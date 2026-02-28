export namespace main {
	
	export class DeveloperInfo {
	    appName: string;
	    version: string;
	    buildDate: string;
	    goVersion: string;
	    wailsVersion: string;
	    author: string;
	    email: string;
	    githubUrl: string;
	    license: string;
	
	    static createFrom(source: any = {}) {
	        return new DeveloperInfo(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.appName = source["appName"];
	        this.version = source["version"];
	        this.buildDate = source["buildDate"];
	        this.goVersion = source["goVersion"];
	        this.wailsVersion = source["wailsVersion"];
	        this.author = source["author"];
	        this.email = source["email"];
	        this.githubUrl = source["githubUrl"];
	        this.license = source["license"];
	    }
	}

}

export namespace metrics {
	
	export class DiskIOStats {
	    read_count: number;
	    write_count: number;
	    read_bytes: number;
	    write_bytes: number;
	    read_time: number;
	    write_time: number;
	    io_time: number;
	
	    static createFrom(source: any = {}) {
	        return new DiskIOStats(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.read_count = source["read_count"];
	        this.write_count = source["write_count"];
	        this.read_bytes = source["read_bytes"];
	        this.write_bytes = source["write_bytes"];
	        this.read_time = source["read_time"];
	        this.write_time = source["write_time"];
	        this.io_time = source["io_time"];
	    }
	}
	export class InterfaceStats {
	    name: string;
	    bytes_recv: number;
	    bytes_sent: number;
	
	    static createFrom(source: any = {}) {
	        return new InterfaceStats(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.name = source["name"];
	        this.bytes_recv = source["bytes_recv"];
	        this.bytes_sent = source["bytes_sent"];
	    }
	}
	export class NetworkStats {
	    total_bytes_recv: number;
	    total_bytes_sent: number;
	    interfaces: InterfaceStats[];
	
	    static createFrom(source: any = {}) {
	        return new NetworkStats(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.total_bytes_recv = source["total_bytes_recv"];
	        this.total_bytes_sent = source["total_bytes_sent"];
	        this.interfaces = this.convertValues(source["interfaces"], InterfaceStats);
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	export class PartitionStats {
	    device: string;
	    mountpoint: string;
	    fstype: string;
	    total: number;
	    used: number;
	    used_percent: number;
	
	    static createFrom(source: any = {}) {
	        return new PartitionStats(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.device = source["device"];
	        this.mountpoint = source["mountpoint"];
	        this.fstype = source["fstype"];
	        this.total = source["total"];
	        this.used = source["used"];
	        this.used_percent = source["used_percent"];
	    }
	}
	export class SystemStats {
	    cpu_usage: number;
	    per_core_cpu: number[];
	    load_avg_1: number;
	    load_avg_5: number;
	    load_avg_15: number;
	    cpu_temp: number;
	    ram_total: number;
	    ram_used: number;
	    ram_buffers: number;
	    ram_cached: number;
	    ram_usage: number;
	    swap_total: number;
	    swap_used: number;
	    swap_usage: number;
	    storage_total: number;
	    storage_used: number;
	    storage_usage: number;
	    partitions: PartitionStats[];
	    disk_io: DiskIOStats;
	    hostname: string;
	    uptime: number;
	    kernel: string;
	    health_score: number;
	    health_text: string;
	
	    static createFrom(source: any = {}) {
	        return new SystemStats(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.cpu_usage = source["cpu_usage"];
	        this.per_core_cpu = source["per_core_cpu"];
	        this.load_avg_1 = source["load_avg_1"];
	        this.load_avg_5 = source["load_avg_5"];
	        this.load_avg_15 = source["load_avg_15"];
	        this.cpu_temp = source["cpu_temp"];
	        this.ram_total = source["ram_total"];
	        this.ram_used = source["ram_used"];
	        this.ram_buffers = source["ram_buffers"];
	        this.ram_cached = source["ram_cached"];
	        this.ram_usage = source["ram_usage"];
	        this.swap_total = source["swap_total"];
	        this.swap_used = source["swap_used"];
	        this.swap_usage = source["swap_usage"];
	        this.storage_total = source["storage_total"];
	        this.storage_used = source["storage_used"];
	        this.storage_usage = source["storage_usage"];
	        this.partitions = this.convertValues(source["partitions"], PartitionStats);
	        this.disk_io = this.convertValues(source["disk_io"], DiskIOStats);
	        this.hostname = source["hostname"];
	        this.uptime = source["uptime"];
	        this.kernel = source["kernel"];
	        this.health_score = source["health_score"];
	        this.health_text = source["health_text"];
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}

}

export namespace process {
	
	export class CleanupStatus {
	    task: string;
	    success: boolean;
	    message: string;
	
	    static createFrom(source: any = {}) {
	        return new CleanupStatus(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.task = source["task"];
	        this.success = source["success"];
	        this.message = source["message"];
	    }
	}
	export class DockerContainer {
	    id: string;
	    names: string;
	    image: string;
	    status: string;
	    state: string;
	
	    static createFrom(source: any = {}) {
	        return new DockerContainer(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.id = source["id"];
	        this.names = source["names"];
	        this.image = source["image"];
	        this.status = source["status"];
	        this.state = source["state"];
	    }
	}
	export class ProcessInfo {
	    pid: number;
	    ppid: number;
	    name: string;
	    username: string;
	    cpu_percent: number;
	    memory_percent: number;
	    status: string;
	    is_system: boolean;
	    num_threads: number;
	    num_fds: number;
	    open_ports: string[];
	    is_zombie: boolean;
	    memory_trend: string;
	    docker_id: string;
	    cpu_history: number[];
	    memory_history: number[];
	
	    static createFrom(source: any = {}) {
	        return new ProcessInfo(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.pid = source["pid"];
	        this.ppid = source["ppid"];
	        this.name = source["name"];
	        this.username = source["username"];
	        this.cpu_percent = source["cpu_percent"];
	        this.memory_percent = source["memory_percent"];
	        this.status = source["status"];
	        this.is_system = source["is_system"];
	        this.num_threads = source["num_threads"];
	        this.num_fds = source["num_fds"];
	        this.open_ports = source["open_ports"];
	        this.is_zombie = source["is_zombie"];
	        this.memory_trend = source["memory_trend"];
	        this.docker_id = source["docker_id"];
	        this.cpu_history = source["cpu_history"];
	        this.memory_history = source["memory_history"];
	    }
	}
	export class GroupedProcessInfo {
	    name: string;
	    cpu_percent: number;
	    memory_percent: number;
	    count: number;
	    is_system: boolean;
	    processes: ProcessInfo[];
	
	    static createFrom(source: any = {}) {
	        return new GroupedProcessInfo(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.name = source["name"];
	        this.cpu_percent = source["cpu_percent"];
	        this.memory_percent = source["memory_percent"];
	        this.count = source["count"];
	        this.is_system = source["is_system"];
	        this.processes = this.convertValues(source["processes"], ProcessInfo);
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	
	export class ProcessNode {
	    pid: number;
	    ppid: number;
	    name: string;
	    username: string;
	    cpu_percent: number;
	    memory_percent: number;
	    status: string;
	    is_system: boolean;
	    num_threads: number;
	    num_fds: number;
	    open_ports: string[];
	    is_zombie: boolean;
	    memory_trend: string;
	    docker_id: string;
	    cpu_history: number[];
	    memory_history: number[];
	    children: ProcessNode[];
	
	    static createFrom(source: any = {}) {
	        return new ProcessNode(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.pid = source["pid"];
	        this.ppid = source["ppid"];
	        this.name = source["name"];
	        this.username = source["username"];
	        this.cpu_percent = source["cpu_percent"];
	        this.memory_percent = source["memory_percent"];
	        this.status = source["status"];
	        this.is_system = source["is_system"];
	        this.num_threads = source["num_threads"];
	        this.num_fds = source["num_fds"];
	        this.open_ports = source["open_ports"];
	        this.is_zombie = source["is_zombie"];
	        this.memory_trend = source["memory_trend"];
	        this.docker_id = source["docker_id"];
	        this.cpu_history = source["cpu_history"];
	        this.memory_history = source["memory_history"];
	        this.children = this.convertValues(source["children"], ProcessNode);
	    }
	
		convertValues(a: any, classs: any, asMap: boolean = false): any {
		    if (!a) {
		        return a;
		    }
		    if (a.slice && a.map) {
		        return (a as any[]).map(elem => this.convertValues(elem, classs));
		    } else if ("object" === typeof a) {
		        if (asMap) {
		            for (const key of Object.keys(a)) {
		                a[key] = new classs(a[key]);
		            }
		            return a;
		        }
		        return new classs(a);
		    }
		    return a;
		}
	}
	export class SystemService {
	    name: string;
	    load_state: string;
	    active_state: string;
	    sub_state: string;
	    description: string;
	
	    static createFrom(source: any = {}) {
	        return new SystemService(source);
	    }
	
	    constructor(source: any = {}) {
	        if ('string' === typeof source) source = JSON.parse(source);
	        this.name = source["name"];
	        this.load_state = source["load_state"];
	        this.active_state = source["active_state"];
	        this.sub_state = source["sub_state"];
	        this.description = source["description"];
	    }
	}

}

