package process

import (
	"bytes"
	"fmt"
	"os/exec"
	"strings"
)

type SystemService struct {
	Name        string `json:"name"`
	LoadState   string `json:"load_state"`
	ActiveState string `json:"active_state"`
	SubState    string `json:"sub_state"`
	Description string `json:"description"`
}

func GetSystemdServices() ([]SystemService, error) {
	cmd := exec.Command("systemctl", "list-units", "--type=service", "--all", "--no-pager", "--no-legend")
	out, err := cmd.Output()
	if err != nil {
		return nil, fmt.Errorf("failed to list services: %v", err)
	}

	var services []SystemService
	lines := strings.Split(string(out), "\n")
	for _, line := range lines {
		line = strings.TrimSpace(line)
		if line == "" || strings.HasPrefix(line, "LOAD") {
			continue
		}

		parts := strings.Fields(line)
		// Unit Load Active Sub Description
		if len(parts) >= 5 {
			desc := strings.Join(parts[4:], " ")

			services = append(services, SystemService{
				Name:        parts[0],
				LoadState:   parts[1],
				ActiveState: parts[2],
				SubState:    parts[3],
				Description: desc,
			})
		}
	}

	return services, nil
}

func ManageSystemdService(action, serviceName, password string) (string, error) {
	allowedActions := map[string]bool{
		"start":   true,
		"stop":    true,
		"restart": true,
		"enable":  true,
		"disable": true,
	}

	if !allowedActions[action] {
		return "", fmt.Errorf("invalid action: %s", action)
	}

	cmd := exec.Command("sudo", "-S", "systemctl", action, serviceName)
	cmd.Stdin = bytes.NewBufferString(password + "\n")
	out, err := cmd.CombinedOutput()
	if err != nil {
		return "", fmt.Errorf("action %s on %s failed: %v, output: %s", action, serviceName, err, string(out))
	}

	return string(out), nil
}

func GetServiceLogs(serviceName string) (string, error) {
	cmd := exec.Command("journalctl", "-u", serviceName, "--no-pager", "-n", "100")
	out, err := cmd.CombinedOutput()
	if err != nil {
		return "", fmt.Errorf("failed to get logs: %v, output: %s", err, string(out))
	}

	if len(out) == 0 {
		return "No logs available for this service.", nil
	}

	return string(out), nil
}
