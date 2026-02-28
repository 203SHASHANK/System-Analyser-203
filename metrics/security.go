package metrics

import (
	"context"
	"os/exec"
	"strconv"
	"strings"
	"time"
)

type SecuritySignals struct {
	FailedSSH       int    `json:"failed_ssh_attempts"`
	RootLogin       bool   `json:"root_login_detected"`
	FirewallStatus  string `json:"firewall_status"`
	SuspiciousPorts []int  `json:"suspicious_ports"`
}

func GetSecuritySignals() SecuritySignals {
	sig := SecuritySignals{
		FailedSSH:      0,
		RootLogin:      false,
		FirewallStatus: "unknown",
	}

	ctx, cancel := context.WithTimeout(context.Background(), 2*time.Second)
	defer cancel()

	// 1. Failed SSH Attempts (requires parsing auth.log via journalctl or grep)
	// Fallback/Simulate logic if permissions fail.
	cmdSSH := exec.CommandContext(ctx, "sudo", "-n", "journalctl", "-u", "ssh", "--since", "today", "--grep", "Failed password")
	outSSH, errSSH := cmdSSH.Output()
	if errSSH == nil {
		lines := strings.Split(string(outSSH), "\n")
		for _, l := range lines {
			if strings.TrimSpace(l) != "" {
				sig.FailedSSH++
			}
		}
	}

	// 2. Root Logins
	cmdRoot := exec.CommandContext(ctx, "sudo", "-n", "journalctl", "-u", "ssh", "--since", "today", "--grep", "Accepted.*root")
	outRoot, errRoot := cmdRoot.Output()
	if errRoot == nil && len(strings.TrimSpace(string(outRoot))) > 0 {
		sig.RootLogin = true
	}

	// 3. Firewall Status (UFW)
	cmdFW := exec.CommandContext(ctx, "sudo", "-n", "ufw", "status")
	outFW, errFW := cmdFW.Output()
	if errFW == nil {
		if strings.Contains(strings.ToLower(string(outFW)), "active") {
			sig.FirewallStatus = "active"
		} else {
			sig.FirewallStatus = "inactive"
		}
	} else {
		// Try iptables fallback just in case
		cmdIP := exec.CommandContext(ctx, "sudo", "-n", "iptables", "-L")
		if err := cmdIP.Run(); err == nil {
			sig.FirewallStatus = "active (iptables)"
		} else {
			sig.FirewallStatus = "permission denied or inactive"
		}
	}

	// 4. Suspicious Ports (checking listening ports)
	cmdSS := exec.CommandContext(ctx, "ss", "-tuln")
	outSS, errSS := cmdSS.Output()
	if errSS == nil {
		lines := strings.Split(string(outSS), "\n")
		// Common suspicious or high-risk ports if exposed openly: 23 (Telnet), 21 (FTP), 3389 (RDP)
		riskPorts := map[int]bool{23: true, 21: true, 3389: true, 4444: true}

		for _, line := range lines {
			if !strings.Contains(line, "LISTEN") {
				continue
			}
			parts := strings.Fields(line)
			if len(parts) >= 5 {
				localAddr := parts[4]
				addrParts := strings.Split(localAddr, ":")
				if len(addrParts) > 0 {
					portStr := addrParts[len(addrParts)-1]
					port, err := strconv.Atoi(portStr)
					if err == nil && riskPorts[port] {
						// Only add if not already in list
						found := false
						for _, p := range sig.SuspiciousPorts {
							if p == port {
								found = true
								break
							}
						}
						if !found {
							sig.SuspiciousPorts = append(sig.SuspiciousPorts, port)
						}
					}
				}
			}
		}
	}

	return sig
}
