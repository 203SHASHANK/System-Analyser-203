package metrics

import (
	"fmt"
	"math"
	"system-analyzer/process"
)

type PredictiveInsight struct {
	Type     string `json:"type"`     // e.g., "disk", "memory", "cpu", "docker"
	Severity string `json:"severity"` // "info", "warning", "critical"
	Message  string `json:"message"`
}

type IntelligenceData struct {
	DynamicScore int                 `json:"dynamic_score"`
	ScoreTrend   string              `json:"score_trend"` // "up", "down", "stable"
	Insights     []PredictiveInsight `json:"insights"`
}

var previousScore = 100

func GetIntelligenceData(sys SystemStats, security SecuritySignals) IntelligenceData {
	dockerContainers := process.GetDockerContainers()
	score := 100.0
	var insights []PredictiveInsight

	// 1. CPU Stability
	if sys.CPUUsage > 90 {
		score -= 15
		insights = append(insights, PredictiveInsight{"cpu", "critical", "CPU spike anomaly detected. System is under extreme load."})
	} else if sys.CPUUsage > 75 {
		score -= 5
		insights = append(insights, PredictiveInsight{"cpu", "warning", "Sustained high CPU usage detected."})
	}

	// 2. Memory Pressure
	if sys.RAMUsage > 95 {
		score -= 20
		insights = append(insights, PredictiveInsight{"memory", "critical", "Critically high memory usage. The system may slow down or freeze."})
	} else if sys.RAMUsage > 85 {
		score -= 10
		insights = append(insights, PredictiveInsight{"memory", "warning", "High memory pressure. Consider clearing caches."})
	}

	// 3. Disk I/O & Capacity
	if sys.StorageUsage > 95 {
		score -= 25
		insights = append(insights, PredictiveInsight{"disk", "critical", "Disk is almost completely full. Please free up space immediately to prevent data loss."})
	} else if sys.StorageUsage > 85 {
		score -= 10
		insights = append(insights, PredictiveInsight{"disk", "warning", "Disk capacity warning. Predicting full capacity soon at current rate."})
	}

	// 4. Docker Health
	deadCount := 0
	restartingCount := 0
	for _, c := range dockerContainers {
		if c.State == "dead" {
			deadCount++
		}
		if c.State == "restarting" {
			restartingCount++
		}
	}

	if restartingCount > 0 {
		score -= float64(restartingCount * 5)
		insights = append(insights, PredictiveInsight{"docker", "warning", fmt.Sprintf("%d Docker container(s) are restarting repeatedly. This may indicate a configuration issue.", restartingCount)})
	}
	if deadCount > 0 {
		score -= float64(deadCount * 2)
	}

	// 5. Security Risk Signals
	if security.FailedSSH > 50 {
		score -= 20
		insights = append(insights, PredictiveInsight{"security", "critical", "Many failed SSH logins detected. Possible unauthorized access attempt."})
	} else if security.FailedSSH > 10 {
		score -= 5
		insights = append(insights, PredictiveInsight{"security", "warning", "Elevated failed SSH attempts detected."})
	}

	if security.RootLogin {
		score -= 10
		insights = append(insights, PredictiveInsight{"security", "warning", "Direct Root login detected."})
	}

	if security.FirewallStatus != "active" {
		score -= 15
		insights = append(insights, PredictiveInsight{"security", "warning", "Firewall is NOT active. System is exposed."})
	}

	if len(security.SuspiciousPorts) > 0 {
		score -= 10
		insights = append(insights, PredictiveInsight{"security", "warning", fmt.Sprintf("Suspicious open ports detected: %v", append([]int(nil), security.SuspiciousPorts...))})
	}

	if len(insights) == 0 {
		insights = append(insights, PredictiveInsight{"info", "info", "All predictive metrics are stable. No immediate threats detected."})
	}

	finalScore := int(math.Max(0, math.Min(100, score)))

	trend := "stable"
	if finalScore > previousScore {
		trend = "up"
	} else if finalScore < previousScore {
		trend = "down"
	}
	previousScore = finalScore

	return IntelligenceData{
		DynamicScore: finalScore,
		ScoreTrend:   trend,
		Insights:     insights,
	}
}
