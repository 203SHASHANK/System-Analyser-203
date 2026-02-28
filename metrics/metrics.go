package metrics

import (
	"math"
	"strings"
	"time"

	"github.com/shirou/gopsutil/v3/cpu"
	"github.com/shirou/gopsutil/v3/disk"
	"github.com/shirou/gopsutil/v3/host"
	"github.com/shirou/gopsutil/v3/load"
	"github.com/shirou/gopsutil/v3/mem"
	"github.com/shirou/gopsutil/v3/net"
)

type PartitionStats struct {
	Device      string  `json:"device"`
	Mountpoint  string  `json:"mountpoint"`
	Fstype      string  `json:"fstype"`
	Total       uint64  `json:"total"`
	Used        uint64  `json:"used"`
	UsedPercent float64 `json:"used_percent"`
}

type DiskIOStats struct {
	ReadCount  uint64 `json:"read_count"`
	WriteCount uint64 `json:"write_count"`
	ReadBytes  uint64 `json:"read_bytes"`
	WriteBytes uint64 `json:"write_bytes"`
	ReadTime   uint64 `json:"read_time"`
	WriteTime  uint64 `json:"write_time"`
	IoTime     uint64 `json:"io_time"`
}

type SystemStats struct {
	// CPU
	CPUUsage   float64   `json:"cpu_usage"`
	PerCoreCPU []float64 `json:"per_core_cpu"`
	LoadAvg1   float64   `json:"load_avg_1"`
	LoadAvg5   float64   `json:"load_avg_5"`
	LoadAvg15  float64   `json:"load_avg_15"`
	CPUTemp    float64   `json:"cpu_temp"`

	// Memory
	RAMTotal   uint64  `json:"ram_total"`
	RAMUsed    uint64  `json:"ram_used"`
	RAMBuffers uint64  `json:"ram_buffers"`
	RAMCached  uint64  `json:"ram_cached"`
	RAMUsage   float64 `json:"ram_usage"`
	SwapTotal  uint64  `json:"swap_total"`
	SwapUsed   uint64  `json:"swap_used"`
	SwapUsage  float64 `json:"swap_usage"`

	// Storage
	StorageTotal uint64           `json:"storage_total"`
	StorageUsed  uint64           `json:"storage_used"`
	StorageUsage float64          `json:"storage_usage"`
	Partitions   []PartitionStats `json:"partitions"`
	DiskIO       DiskIOStats      `json:"disk_io"`

	// Host Info
	Hostname string `json:"hostname"`
	Uptime   uint64 `json:"uptime"`
	Kernel   string `json:"kernel"`

	// Intelligence
	HealthScore int    `json:"health_score"`
	HealthText  string `json:"health_text"`
}

type InterfaceStats struct {
	Name      string `json:"name"`
	BytesRecv uint64 `json:"bytes_recv"`
	BytesSent uint64 `json:"bytes_sent"`
}

type NetworkStats struct {
	TotalBytesRecv uint64           `json:"total_bytes_recv"`
	TotalBytesSent uint64           `json:"total_bytes_sent"`
	Interfaces     []InterfaceStats `json:"interfaces"`
}

var lastNetStats map[string]net.IOCountersStat
var lastNetTime time.Time
var lastIOTime time.Time

func GetSystemStats() SystemStats {
	var stats SystemStats

	// CPU
	cpuP, _ := cpu.Percent(0, false)
	if len(cpuP) > 0 {
		stats.CPUUsage = cpuP[0]
	}
	stats.PerCoreCPU, _ = cpu.Percent(0, true)

	loadAvg, _ := load.Avg()
	if loadAvg != nil {
		stats.LoadAvg1 = loadAvg.Load1
		stats.LoadAvg5 = loadAvg.Load5
		stats.LoadAvg15 = loadAvg.Load15
	}

	// Temperature (Optional, might not work on all systems without sensors)
	stats.CPUTemp = 0 // Placeholder, as gopsutil sensors are sometimes unstable on VM

	// RAM
	v, _ := mem.VirtualMemory()
	if v != nil {
		stats.RAMTotal = v.Total
		stats.RAMUsed = v.Used
		stats.RAMBuffers = v.Buffers
		stats.RAMCached = v.Cached
		stats.RAMUsage = v.UsedPercent
		stats.SwapTotal = v.SwapTotal
		stats.SwapUsed = v.SwapCached

		if v.SwapTotal > 0 {
			stats.SwapUsage = float64(v.SwapCached) / float64(v.SwapTotal) * 100
		}
	}

	// Disk Storage (Root + Partitions)
	d, _ := disk.Usage("/")
	if d != nil {
		stats.StorageTotal = d.Total
		stats.StorageUsed = d.Used
		stats.StorageUsage = d.UsedPercent
	}

	partitions, _ := disk.Partitions(false)
	for _, p := range partitions {
		if !strings.HasPrefix(p.Device, "/dev/") {
			continue // skip loop devices and tmpfs
		}
		u, err := disk.Usage(p.Mountpoint)
		if err == nil {
			stats.Partitions = append(stats.Partitions, PartitionStats{
				Device:      p.Device,
				Mountpoint:  p.Mountpoint,
				Fstype:      p.Fstype,
				Total:       u.Total,
				Used:        u.Used,
				UsedPercent: u.UsedPercent,
			})
		}
	}

	// Disk I/O
	ioStats, _ := disk.IOCounters()
	for _, stat := range ioStats {
		// Aggregate all drives
		stats.DiskIO.ReadCount += stat.ReadCount
		stats.DiskIO.WriteCount += stat.WriteCount
		stats.DiskIO.ReadBytes += stat.ReadBytes
		stats.DiskIO.WriteBytes += stat.WriteBytes
		stats.DiskIO.ReadTime += stat.ReadTime
		stats.DiskIO.WriteTime += stat.WriteTime
		stats.DiskIO.IoTime += stat.IoTime
	}

	// Host Uptime & Kernel
	h, _ := host.Info()
	if h != nil {
		stats.Uptime = h.Uptime
		stats.Kernel = h.KernelVersion
		stats.Hostname = h.Hostname
	}

	// Calculate Health Score
	score := 100.0
	score -= stats.CPUUsage * 0.4
	score -= stats.RAMUsage * 0.4
	score -= stats.StorageUsage * 0.2

	if stats.LoadAvg1 > float64(len(stats.PerCoreCPU)) {
		score -= 10 // Penalize if load avg exceeds core count
	}

	stats.HealthScore = int(math.Max(0, math.Min(100, score)))

	if stats.HealthScore > 80 {
		stats.HealthText = "Your system is running smoothly"
	} else if stats.HealthScore > 50 {
		stats.HealthText = "Moderate load detected"
	} else {
		stats.HealthText = "High resource usage detected"
	}

	return stats
}

func GetNetworkStats() NetworkStats {
	counters, _ := net.IOCounters(true)
	var stats NetworkStats
	now := time.Now()

	if lastNetStats == nil {
		lastNetStats = make(map[string]net.IOCountersStat)
		lastNetTime = now
	}

	timeDiff := now.Sub(lastNetTime).Seconds()
	if timeDiff <= 0 {
		timeDiff = 1.0 // Prevent division by zero, default to 1 sec
	}

	for _, c := range counters {
		if strings.HasPrefix(c.Name, "lo") || strings.HasPrefix(c.Name, "docker") || strings.HasPrefix(c.Name, "veth") || strings.HasPrefix(c.Name, "br-") {
			continue
		}

		var bytesRecv, bytesSent uint64
		if last, ok := lastNetStats[c.Name]; ok {
			// Calculate rate per second
			bytesRecv = uint64(float64(c.BytesRecv-last.BytesRecv) / timeDiff)
			bytesSent = uint64(float64(c.BytesSent-last.BytesSent) / timeDiff)
		} else {
			// First tick, we can't accurately know speed, so report 0
			bytesRecv = 0
			bytesSent = 0
		}

		lastNetStats[c.Name] = c

		stats.Interfaces = append(stats.Interfaces, InterfaceStats{
			Name:      c.Name,
			BytesRecv: bytesRecv,
			BytesSent: bytesSent,
		})

		stats.TotalBytesRecv += bytesRecv
		stats.TotalBytesSent += bytesSent
	}

	lastNetTime = now
	return stats
}
