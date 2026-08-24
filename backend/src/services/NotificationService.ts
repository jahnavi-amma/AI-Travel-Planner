export interface NotificationService {
  sendEmail(to: string, subject: string, body: string): Promise<void>;
  sendSMS(to: string, message: string): Promise<void>;
}

export class ConsoleNotificationService implements NotificationService {
  async sendEmail(to: string, subject: string, body: string): Promise<void> {
    console.log(`[EMAIL NOTIFICATION] to: ${to} | Subject: ${subject}`);
    console.log(`[EMAIL BODY]:\n${body}`);
  }

  async sendSMS(to: string, message: string): Promise<void> {
    console.log(`[SMS NOTIFICATION] to: ${to} | Message: ${message}`);
  }
}

export function getNotificationService(): NotificationService {
  return new ConsoleNotificationService();
}
