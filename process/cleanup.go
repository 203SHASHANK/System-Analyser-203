package process

import (
	"context"
	"fmt"
	"os/exec"
	"strings"
	"time"
)

type CleanupStatus struct {
	Task    string `json:"task"`
	Success bool   `json:"success"`
	Message string `json:"message"`
}

func RunCleanupTask(task string, password string) CleanupStatus {
	ctx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
	defer cancel()

	var cmdStr string

	switch task {
	case "apt":
		cmdStr = "apt-get clean"
	case "journal":
		cmdStr = "journalctl --vacuum-time=3d"
	case "temp":
		cmdStr = "rm -rf /tmp/*"
	default:
		return CleanupStatus{Task: task, Success: false, Message: "Unknown cleanup task"}
	}

	cmd := exec.CommandContext(ctx, "sudo", "-S", "sh", "-c", cmdStr)
	cmd.Stdin = strings.NewReader(password + "\n")

	out, err := cmd.CombinedOutput()
	if err != nil {
		outStr := strings.ToLower(string(out))
		if strings.Contains(outStr, "incorrect password") || strings.Contains(outStr, "try again") || strings.Contains(outStr, "authentication failure") {
			return CleanupStatus{
				Task:    task,
				Success: false,
				Message: "Incorrect password. Please try again.",
			}
		}
		return CleanupStatus{
			Task:    task,
			Success: false,
			Message: fmt.Sprintf("Failed: %v. Output: %s", err, string(out)),
		}
	}

	return CleanupStatus{
		Task:    task,
		Success: true,
		Message: "Task completed successfully.",
	}
}
