package process

import (
	"bytes"
	"fmt"
	"log"
	"os/exec"
	"os/user"
	"strconv"

	"github.com/shirou/gopsutil/v3/process"
)

func GracefulStop(pid int32) error {
	p, err := process.NewProcess(pid)
	if err != nil {
		return err
	}

	if isSystemProcess(p) {
		log.Printf("BLOCKED: Attempted to stop critical process PID %d", pid)
		return fmt.Errorf("Operation blocked: Critical system process cannot be terminated.")
	}

	return p.Terminate() // SIGTERM
}

func ForceKill(pid int32) error {
	p, err := process.NewProcess(pid)
	if err != nil {
		return err
	}

	if isSystemProcess(p) {
		log.Printf("BLOCKED: Attempted to force kill critical process PID %d", pid)
		return fmt.Errorf("Operation blocked: Critical system process cannot be terminated.")
	}

	return p.Kill() // SIGKILL
}

func ChangePriority(pid int32, nice int, password string) error {
	p, err := process.NewProcess(pid)
	if err != nil {
		return err
	}

	if isSystemProcess(p) {
		log.Printf("BLOCKED: Attempted to reprioritize critical process PID %d", pid)
		return fmt.Errorf("Insufficient permissions to change priority.")
	}

	pUser, _ := p.Username()
	currentUser, errUser := user.Current()
	var currentUsername string
	if errUser == nil {
		currentUsername = currentUser.Username
	}

	needsSudo := false
	if currentUsername != "root" {
		if pUser == "root" || nice < 0 {
			needsSudo = true
		}
		if pUser != currentUsername && pUser != "" {
			needsSudo = true
		}
	}

	var cmd *exec.Cmd
	if needsSudo {
		if password == "" {
			return fmt.Errorf("ELEVATION_REQUIRED")
		}
		// Use sudo with password
		cmd = exec.Command("sudo", "-S", "renice", "-n", strconv.Itoa(nice), "-p", strconv.FormatInt(int64(pid), 10))
		cmd.Stdin = bytes.NewBufferString(password + "\n")
	} else {
		cmd = exec.Command("renice", "-n", strconv.Itoa(nice), "-p", strconv.FormatInt(int64(pid), 10))
	}

	out, errCmd := cmd.CombinedOutput()
	if errCmd != nil {
		if needsSudo {
			return fmt.Errorf("Incorrect password or insufficient permissions. (%s)", string(out))
		}
		return fmt.Errorf("Insufficient permissions to change priority. (renice failed: %s)", string(out))
	}

	return nil
}
