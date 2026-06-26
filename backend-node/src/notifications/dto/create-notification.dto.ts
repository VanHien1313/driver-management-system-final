export interface CreateNotificationDto {
  recipientId: number;
  title: string;
  message?: string;
  type: string;
  reference?: any; // JSON stringifiable object
}
