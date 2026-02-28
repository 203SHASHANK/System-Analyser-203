package process

import (
	"bufio"
	"context"
	"fmt"
	"io"
	"net/http"
	"os/exec"
	"sort"
	"strings"
	"time"

	"log"

	"github.com/shirou/gopsutil/v3/process"
)

type ProcessInfo struct {
	PID           int32     `json:"pid"`
	PPID          int32     `json:"ppid"`
	Name          string    `json:"name"`
	Username      string    `json:"username"`
	CPUPercent    float64   `json:"cpu_percent"`
	MemoryPerc    float32   `json:"memory_percent"`
	Status        string    `json:"status"`
	IsSystem      bool      `json:"is_system"`
	NumThreads    int32     `json:"num_threads"`
	NumFDs        int32     `json:"num_fds"`
	OpenPorts     []string  `json:"open_ports"`
	IsZombie      bool      `json:"is_zombie"`
	MemoryTrend   string    `json:"memory_trend"`
	DockerID      string    `json:"docker_id"`
	CPUHistory    []float64 `json:"cpu_history"`
	MemoryHistory []float32 `json:"memory_history"`
}

type GroupedProcessInfo struct {
	Name       string        `json:"name"`
	CPUPercent float64       `json:"cpu_percent"`
	MemoryPerc float32       `json:"memory_percent"`
	Count      int           `json:"count"`
	IsSystem   bool          `json:"is_system"`
	Processes  []ProcessInfo `json:"processes"`
}

type DockerContainer struct {
	ID     string `json:"id"`
	Names  string `json:"names"`
	Image  string `json:"image"`
	Status string `json:"status"`
	State  string `json:"state"`
}

func GetTopProcesses() []ProcessInfo {
	procs, err := process.Processes()
	if err != nil {
		return nil
	}

	var procList []ProcessInfo
	dockerMap := make(map[int32]string) // Optional: Populate Docker mapping here

	for _, p := range procs {
		info := EnrichProcess(p, dockerMap)
		if info.Name != "" {
			procList = append(procList, info)
		}
	}

	// Sort by CPU usage descending
	sort.Slice(procList, func(i, j int) bool {
		return procList[i].CPUPercent > procList[j].CPUPercent
	})

	if len(procList) > 100 {
		return procList[:100] // Send more for advanced view
	}
	return procList
}

func GetGroupedProcesses() []GroupedProcessInfo {
	procs, err := process.Processes()
	if err != nil {
		return nil
	}

	groupMap := make(map[string]*GroupedProcessInfo)
	dockerMap := make(map[int32]string)

	for _, p := range procs {
		procInfo := EnrichProcess(p, dockerMap)
		if procInfo.Name == "" {
			continue
		}

		if group, exists := groupMap[procInfo.Name]; exists {
			group.CPUPercent += procInfo.CPUPercent
			group.MemoryPerc += procInfo.MemoryPerc
			group.Count++
			group.Processes = append(group.Processes, procInfo)
		} else {
			groupMap[procInfo.Name] = &GroupedProcessInfo{
				Name:       procInfo.Name,
				CPUPercent: procInfo.CPUPercent,
				MemoryPerc: procInfo.MemoryPerc,
				Count:      1,
				IsSystem:   procInfo.IsSystem,
				Processes:  []ProcessInfo{procInfo},
			}
		}
	}

	var groupedList []GroupedProcessInfo
	for _, g := range groupMap {
		// Sort processes within the group
		sort.Slice(g.Processes, func(i, j int) bool {
			return g.Processes[i].CPUPercent > g.Processes[j].CPUPercent
		})
		groupedList = append(groupedList, *g)
	}

	sort.Slice(groupedList, func(i, j int) bool {
		return groupedList[i].CPUPercent > groupedList[j].CPUPercent
	})

	if len(groupedList) > 100 {
		return groupedList[:100]
	}
	return groupedList
}

type ProcessNode struct {
	ProcessInfo
	Children []ProcessNode `json:"children"`
}

func GetProcessTree() []ProcessNode {
	procs, err := process.Processes()
	if err != nil {
		return nil
	}

	procMap := make(map[int32]ProcessNode)
	dockerMap := make(map[int32]string)

	for _, p := range procs {
		info := EnrichProcess(p, dockerMap)
		if info.Name != "" {
			procMap[info.PID] = ProcessNode{ProcessInfo: info, Children: []ProcessNode{}}
		}
	}

	var rootNodes []ProcessNode

	// Build the tree
	for _, node := range procMap {
		if node.PPID == 0 || node.PPID == node.PID {
			rootNodes = append(rootNodes, node)
		} else {
			// Find parent
			if parent, exists := procMap[node.PPID]; exists {
				parent.Children = append(parent.Children, node)
				procMap[node.PPID] = parent
			} else {
				// Orphan or parent not fetched, put at root
				rootNodes = append(rootNodes, node)
			}
		}
	}

	// Sort roots by CPU usage
	sort.Slice(rootNodes, func(i, j int) bool {
		return rootNodes[i].CPUPercent > rootNodes[j].CPUPercent
	})

	return rootNodes
}

func isSystemProcess(p *process.Process) bool {
	if p == nil {
		return false
	}

	// 1. PID 1 is always critical
	if p.Pid == 1 {
		return true
	}

	// 2. Kernel threads (PPID 2)
	ppid, err := p.Ppid()
	if err == nil && ppid == 2 {
		return true
	}

	// 3. User check - return false for any non-root user process
	user, errUser := p.Username()
	if errUser == nil && user != "root" && user != "" {
		return false
	}

	// 4. Protected list check
	name, errName := p.Name()
	if errName == nil && name != "" {
		sysProcs := []string{"systemd", "init", "dbus-daemon", "kthreadd", "kworker", "sshd", "networkmanager", "dockerd"}
		nameLower := strings.ToLower(name)
		for _, sp := range sysProcs {
			if strings.Contains(nameLower, sp) {
				return true
			}
		}
	}

	return false
}

func KillProcess(pid int32) error {
	p, err := process.NewProcess(pid)
	if err != nil {
		return err
	}

	if isSystemProcess(p) {
		log.Printf("BLOCKED: Attempted to kill critical process PID %d", pid)
		return fmt.Errorf("Operation blocked: Critical system process cannot be terminated.")
	}

	return p.Kill()
}

func GetDockerContainers() []DockerContainer {
	ctx, cancel := context.WithTimeout(context.Background(), 2*time.Second)
	defer cancel()

	// Execute `docker ps -a --format "{{.ID}}|{{.Names}}|{{.Image}}|{{.Status}}|{{.State}}"`
	cmd := exec.CommandContext(ctx, "docker", "ps", "-a", "--format", "{{.ID}}|{{.Names}}|{{.Image}}|{{.Status}}|{{.State}}")
	out, err := cmd.Output()
	if err != nil {
		return nil
	}

	var containers []DockerContainer
	lines := strings.Split(strings.TrimSpace(string(out)), "\n")
	for _, line := range lines {
		if line == "" {
			continue
		}
		parts := strings.Split(line, "|")
		if len(parts) >= 5 {
			containers = append(containers, DockerContainer{
				ID:     parts[0],
				Names:  parts[1],
				Image:  parts[2],
				Status: parts[3],
				State:  parts[4],
			})
		}
	}

	return containers
}

func ManageDockerContainer(action, containerID string) error {
	actionMap := map[string]bool{"start": true, "stop": true, "restart": true}
	if !actionMap[action] {
		return fmt.Errorf("invalid action: %s", action)
	}

	ctx, cancel := context.WithTimeout(context.Background(), 15*time.Second)
	defer cancel()

	cmd := exec.CommandContext(ctx, "docker", action, containerID)
	out, err := cmd.CombinedOutput()
	if err != nil {
		return fmt.Errorf("docker %s error: %v, output: %s", action, err, string(out))
	}

	return nil
}

func GetDockerLogs(containerID string, tail int) (string, error) {
	ctx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()

	cmd := exec.CommandContext(ctx, "docker", "logs", "--tail", fmt.Sprintf("%d", tail), containerID)
	out, err := cmd.CombinedOutput()
	if err != nil {
		return "", fmt.Errorf("docker logs error: %v, output: %s", err, string(out))
	}

	return string(out), nil
}

func StreamDockerLogs(ctx context.Context, containerID string, tail string, w http.ResponseWriter, flusher http.Flusher) error {
	if tail == "" {
		tail = "100"
	}

	// Execute docker logs -f --tail <tail>
	cmd := exec.CommandContext(ctx, "docker", "logs", "-f", "--tail", tail, containerID)

	stdout, err := cmd.StdoutPipe()
	if err != nil {
		return err
	}
	stderr, err := cmd.StderrPipe()
	if err != nil {
		return err
	}

	if err := cmd.Start(); err != nil {
		return err
	}

	// Merge stdout and stderr
	merged := io.MultiReader(stdout, stderr)
	scanner := bufio.NewScanner(merged)

	// Stream logs as SSE events
	for scanner.Scan() {
		line := scanner.Text()
		fmt.Fprintf(w, "data: %s\n\n", line)
		flusher.Flush()
	}

	if err := scanner.Err(); err != nil {
		return err
	}

	return cmd.Wait()
}
