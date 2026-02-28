package main

import (
	"context"
	"fmt"
	"os/exec"
	"strings"

	"system-analyzer/metrics"
	"system-analyzer/process"

	"github.com/wailsapp/wails/v2/pkg/runtime"
)

// App struct
type App struct {
	ctx context.Context
}

// NewApp creates a new App application struct
func NewApp() *App {
	return &App{}
}

// startup is called when the app starts. The context is saved
// so we can call the runtime methods
func (a *App) startup(ctx context.Context) {
	a.ctx = ctx

	// Start Background tasks with limit checking logic later mapped here
	metrics.StartHistoryCollector()
	process.StartProcessHistoryCollector()
}

// shutdown is called at application termination
func (a *App) shutdown(ctx context.Context) {
	// Let internal background loops die naturally without HTTP hanging
}

// System Endpoints
func (a *App) GetSystemStats() metrics.SystemStats {
	return metrics.GetSystemStats()
}

func (a *App) GetNetworkStats() metrics.NetworkStats {
	return metrics.GetNetworkStats()
}

// Process Endpoints
func (a *App) GetTopProcesses() []process.ProcessInfo {
	return process.GetTopProcesses()
}

func (a *App) GetGroupedProcesses() []process.GroupedProcessInfo {
	return process.GetGroupedProcesses()
}

func (a *App) GetProcessTree() []process.ProcessNode {
	return process.GetProcessTree()
}

func (a *App) ProcessSignal(pid int32, action string) error {
	if action == "stop" {
		return process.GracefulStop(pid)
	} else if action == "kill" {
		return process.ForceKill(pid)
	}
	return fmt.Errorf("invalid action")
}

func (a *App) ReniceProcess(pid int32, nice int, password string) error {
	return process.ChangePriority(pid, nice, password)
}

// Docker Endpoints
func (a *App) GetDockerContainers() []process.DockerContainer {
	return process.GetDockerContainers()
}

func (a *App) ManageDockerContainer(action, containerID string) error {
	return process.ManageDockerContainer(action, containerID)
}

func (a *App) GetDockerLogs(containerID string) (string, error) {
	return process.GetDockerLogs(containerID, 200)
}

func (a *App) StartDockerLogStream(containerID string, tail string) error {
	if tail == "" {
		tail = "100"
	}

	// Start emitting logs asynchronously
	go func() {
		ctx, cancel := context.WithCancel(a.ctx)
		defer cancel()

		cmd := exec.CommandContext(ctx, "docker", "logs", "-f", "--tail", tail, containerID)

		stdout, err := cmd.StdoutPipe()
		if err != nil {
			runtime.EventsEmit(a.ctx, "docker_log_"+containerID, fmt.Sprintf("[SERVER ERROR] Pipe failed: %v\n", err))
			return
		}
		stderr, err := cmd.StderrPipe()
		if err != nil {
			runtime.EventsEmit(a.ctx, "docker_log_"+containerID, fmt.Sprintf("[SERVER ERROR] Pipe failed: %v\n", err))
			return
		}

		if err := cmd.Start(); err != nil {
			runtime.EventsEmit(a.ctx, "docker_log_"+containerID, fmt.Sprintf("[SERVER ERROR] Start failed: %v\n", err))
			return
		}

		// Read output lines and emit wails events
		go func() {
			buf := make([]byte, 1024)
			for {
				n, err := stdout.Read(buf)
				if n > 0 {
					lines := strings.Split(string(buf[:n]), "\n")
					for _, line := range lines {
						if line != "" {
							runtime.EventsEmit(a.ctx, "docker_log_"+containerID, line)
						}
					}
				}
				if err != nil {
					break
				}
			}
		}()

		// Read err lines
		go func() {
			buf := make([]byte, 1024)
			for {
				n, err := stderr.Read(buf)
				if n > 0 {
					lines := strings.Split(string(buf[:n]), "\n")
					for _, line := range lines {
						if line != "" {
							runtime.EventsEmit(a.ctx, "docker_log_"+containerID, line)
						}
					}
				}
				if err != nil {
					break
				}
			}
		}()

		cmd.Wait()
		runtime.EventsEmit(a.ctx, "docker_log_"+containerID, "[SERVER] Log stream closed.")
	}()

	return nil
}

// Services Endpoints
func (a *App) GetSystemdServices() ([]process.SystemService, error) {
	return process.GetSystemdServices()
}

func (a *App) ManageSystemdService(action, serviceName, password string) (string, error) {
	return process.ManageSystemdService(action, serviceName, password)
}

func (a *App) GetServiceLogs(serviceName string) (string, error) {
	return process.GetServiceLogs(serviceName)
}

// Cleanup Endpoints
func (a *App) RunCleanupTask(task, password string) process.CleanupStatus {
	return process.RunCleanupTask(task, password)
}

// Dashboard Endpoints
func (a *App) GetDashboardAdvanced() map[string]interface{} {
	sys := metrics.GetSystemStats()
	sec := metrics.GetSecuritySignals()
	intel := metrics.GetIntelligenceData(sys, sec)
	net := metrics.GetNetworkStats()

	return map[string]interface{}{
		"system":       sys,
		"security":     sec,
		"intelligence": intel,
		"network":      net,
	}
}

func (a *App) GetDashboardHistory() map[string]interface{} {
	return map[string]interface{}{
		"history": metrics.GetHistory(),
	}
}

// Developer Info Struct & Method
type DeveloperInfo struct {
	AppName   string `json:"appName"`
	Version   string `json:"version"`
	BuildDate string `json:"buildDate"`
	GoVersion string `json:"goVersion"`
	WailsVer  string `json:"wailsVersion"`
	Author    string `json:"author"`
	Email     string `json:"email"`
	GithubURL string `json:"githubUrl"`
	License   string `json:"license"`
}

func (a *App) GetDeveloperInfo() DeveloperInfo {
	return DeveloperInfo{
		AppName:   "Ubuntu System Analyzer",
		Version:   "1.0.0-desktop",
		BuildDate: "2026", // Ideally injected via ldflags
		GoVersion: "1.25.3",
		WailsVer:  "v2.9.2", // current stable usually ~2.9ish
		Author:    "Shashank",
		Email:     "developer@example.com",
		GithubURL: "https://github.com/shashanks/System-Analyser",
		License:   "MIT License",
	}
}
