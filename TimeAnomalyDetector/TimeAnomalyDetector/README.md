# Timesheet Anomaly Detector

A free, production-ready timesheet anomaly detection system built with Express.js, SQLite, and React.

## Features

- **Four Detection Rules**:
  - R1: Missing evidence (hours logged with no badge/VPN/task activity)
  - R2: Excessive hours (>12h weekday, >8h weekend)
  - R3: Overlapping tasks across different projects
  - R4: Offsite inconsistency (no badge/VPN while logging hours)

- **CSV Data Ingestion**: Upload timesheets, badge logs, VPN sessions, and task logs
- **Web Interface**: Modern React UI for reviewing and managing anomalies
- **Review Workflow**: ACK/ESCALATE/DISMISS/CONFIRM actions
- **Webhook Notifications**: Slack/Teams integration for escalations
- **Demo Data**: Pre-loaded examples for testing

## Quick Start

1. **Install dependencies**:
   ```bash
   npm install
   