package process

import (
	"fmt"
	"strings"
	"sync"
	"time"

	"github.com/shirou/gopsutil/v3/process"
)

type ProcessHistory struct {
	CPU []float64 `json:"cpu"`
	RAM []float32 `json:"ram"`
}

var (
	historyMap   = make(map[int32]*ProcessHistory)
	historyMutex sync.RWMutex
	maxHistory   = 30 // 30 points @ 2s = 60s history
)

func StartProcessHistoryCollector() {
	ticker := time.NewTicker(2 * time.Second)
	go func() {
		for range ticker.C {
			procs, err := process.Processes()
			if err != nil {
				continue
			}

			activePIDs := make(map[int32]bool)
			historyMutex.Lock()
			for _, p := range procs {
				activePIDs[p.Pid] = true
				cpu, errC := p.CPUPercent()
				mem, errM := p.MemoryPercent()

				if errC != nil || errM != nil {
					continue
				}

				h, exists := historyMap[p.Pid]
				if !exists {
					h = &ProcessHistory{
						CPU: make([]float64, 0, maxHistory),
						RAM: make([]float32, 0, maxHistory),
					}
					historyMap[p.Pid] = h
				}

				h.CPU = append(h.CPU, float64(int(cpu*10))/10.0)
				h.RAM = append(h.RAM, float32(int(mem*10))/10.0)

				if len(h.CPU) > maxHistory {
					h.CPU = h.CPU[1:]
					h.RAM = h.RAM[1:]
				}
			}

			// Cleanup dead
			for pid := range historyMap {
				if !activePIDs[pid] {
					delete(historyMap, pid)
				}
			}
			historyMutex.Unlock()
		}
	}()
}

func GetProcessHistory(pid int32) ([]float64, []float32, string) {
	historyMutex.RLock()
	defer historyMutex.RUnlock()

	h, exists := historyMap[pid]
	if !exists {
		return nil, nil, "stable"
	}

	// Calculate trend
	trend := "stable"
	if len(h.RAM) > 10 {
		start := h.RAM[0]
		end := h.RAM[len(h.RAM)-1]
		if end-start > 0.5 { // If RAM grew by > 0.5% over the window
			trend = "up"
		} else if start-end > 0.5 {
			trend = "down"
		}
	}

	// Return copies to prevent race conditions during JSON marshalling
	cpuCopy := make([]float64, len(h.CPU))
	copy(cpuCopy, h.CPU)
	ramCopy := make([]float32, len(h.RAM))
	copy(ramCopy, h.RAM)

	return cpuCopy, ramCopy, trend
}

func EnrichProcess(p *process.Process, dockerMap map[int32]string) ProcessInfo {
	name, _ := p.Name()
	cpuP, _ := p.CPUPercent()
	memP, _ := p.MemoryPercent()
	status, _ := p.Status()
	ppid, _ := p.Ppid()
	user, _ := p.Username()
	threads, _ := p.NumThreads()

	// FDs require permissions, so we ignore errors and default to 0
	fds, _ := p.NumFDs()

	// Connections take a long time, we skip it for speed in the bulk list, or just do an empty list.
	// The user wanted open network ports. Let's get them quickly if possible, else skip.
	var openPorts []string

	conns, err := p.Connections()
	if err == nil {
		portMap := make(map[uint32]bool)
		for _, c := range conns {
			if c.Status == "LISTEN" || c.Status == "ESTABLISHED" {
				if !portMap[c.Laddr.Port] {
					portMap[c.Laddr.Port] = true
					openPorts = append(openPorts, fmt.Sprintf("%d", c.Laddr.Port))
				}
			}
		}
	}

	isZombie := false
	if len(status) > 0 && strings.Contains(status[0], "Z") {
		isZombie = true
	}

	cpuHist, ramHist, trend := GetProcessHistory(p.Pid)

	dockerID := dockerMap[p.Pid] // If we map PIDs to containers

	return ProcessInfo{
		PID:           p.Pid,
		PPID:          ppid,
		Name:          name,
		Username:      user,
		CPUPercent:    cpuP,
		MemoryPerc:    memP,
		Status:        fmt.Sprintf("%v", status),
		IsSystem:      isSystemProcess(p),
		NumThreads:    threads,
		NumFDs:        fds,
		OpenPorts:     openPorts,
		IsZombie:      isZombie,
		MemoryTrend:   trend,
		DockerID:      dockerID,
		CPUHistory:    cpuHist,
		MemoryHistory: ramHist,
	}
}
