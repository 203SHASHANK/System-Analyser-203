package metrics

import (
	"math"
	"sync"
	"time"
)

type HistoryPoint struct {
	Timestamp int64   `json:"timestamp"` // Unix timestamp
	CPUUsage  float64 `json:"cpu_usage"`
	RAMUsage  float64 `json:"ram_usage"`
	Health    int     `json:"health"`
	NetRecv   uint64  `json:"net_recv"`
	NetSent   uint64  `json:"net_sent"`
}

var (
	historyData  []HistoryPoint
	historyMutex sync.Mutex
	maxPoints    = 60 * 24 // 1 point per minute for 24 hours
)

func StartHistoryCollector() {
	ticker := time.NewTicker(1 * time.Minute)
	go func() {
		for range ticker.C {
			sys := GetSystemStats()
			sec := GetSecuritySignals()
			intel := GetIntelligenceData(sys, sec)
			net := GetNetworkStats()

			point := HistoryPoint{
				Timestamp: time.Now().Unix(),
				CPUUsage:  math.Round(sys.CPUUsage*10) / 10,
				RAMUsage:  math.Round(sys.RAMUsage*10) / 10,
				Health:    intel.DynamicScore,
				NetRecv:   net.TotalBytesRecv,
				NetSent:   net.TotalBytesSent,
			}

			historyMutex.Lock()
			historyData = append(historyData, point)
			if len(historyData) > maxPoints {
				historyData = historyData[1:]
			}
			historyMutex.Unlock()
		}
	}()
}

func GetHistory() []HistoryPoint {
	historyMutex.Lock()
	defer historyMutex.Unlock()

	// Return a copy to avoid race conditions during serialization
	copied := make([]HistoryPoint, len(historyData))
	copy(copied, historyData)
	return copied
}
