import axios from "axios";

export class NotificationService {
  private slackWebhookUrl = process.env.SLACK_WEBHOOK_URL;
  private teamsWebhookUrl = process.env.TEAMS_WEBHOOK_URL;

  async sendEscalationNotification(anomaly: any): Promise<void> {
    const message = this.formatAnomalyMessage(anomaly);
    
    const promises: Promise<void>[] = [];
    
    if (this.slackWebhookUrl) {
      promises.push(this.sendSlackNotification(message));
    }
    
    if (this.teamsWebhookUrl) {
      promises.push(this.sendTeamsNotification(message));
    }
    
    if (promises.length > 0) {
      try {
        await Promise.all(promises);
        console.log(`Escalation notifications sent for anomaly ${anomaly.id}`);
      } catch (error) {
        console.error("Failed to send escalation notifications:", error);
      }
    } else {
      console.log("No webhook URLs configured, skipping notifications");
    }
  }

  private formatAnomalyMessage(anomaly: any): string {
    const rules = JSON.parse(anomaly.rulesTriggered);
    return `🚨 Timesheet Anomaly Escalated\n` +
           `Employee: ${anomaly.empCode}\n` +
           `Project: ${anomaly.projectCode}\n` +
           `Date: ${anomaly.date}\n` +
           `Rules: ${rules.join(", ")}\n` +
           `Score: ${anomaly.ensembleScore}\n` +
           `Explanation: ${anomaly.explanation}`;
  }

  private async sendSlackNotification(message: string): Promise<void> {
    const payload = {
      text: message,
      blocks: [
        {
          type: "section",
          text: {
            type: "mrkdwn",
            text: message.replace(/\n/g, "\n")
          }
        }
      ]
    };

    await axios.post(this.slackWebhookUrl!, payload);
  }

  private async sendTeamsNotification(message: string): Promise<void> {
    const payload = {
      "@type": "MessageCard",
      "@context": "http://schema.org/extensions",
      summary: "Timesheet Anomaly Escalated",
      themeColor: "FF0000",
      sections: [
        {
          activityTitle: "Timesheet Anomaly Escalated",
          activitySubtitle: "Requires immediate attention",
          text: message
        }
      ]
    };

    await axios.post(this.teamsWebhookUrl!, payload);
  }
}

export const notificationService = new NotificationService();
