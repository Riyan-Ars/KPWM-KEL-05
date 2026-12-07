import { AppColors } from '../../../core/theme/colors';

export type AlertType = 'hotspotThermal' | 'airQualityDegraded' | 'systemNotice';
export type AlertSeverity = 'info' | 'warning' | 'critical';

export interface AlertModel {
  readonly id: string;
  readonly type: AlertType;
  readonly severity: AlertSeverity;
  readonly title: string;
  readonly summary: string;
  readonly locationName: string;
  readonly distanceKm?: number;
  readonly eventTime: Date;
  readonly source: string;
  readonly isRead: boolean;
  readonly isLocal: boolean;
}

export function getAlertSeverityColor(severity: AlertSeverity): string {
  switch (severity) {
    case 'critical':
      return AppColors.statusUnhealthy;
    case 'warning':
      return AppColors.alertOrange;
    case 'info':
      return AppColors.primaryForest;
  }
}

export function getAlertTypeIconName(type: AlertType): string {
  switch (type) {
    case 'hotspotThermal':
      return 'flame-outline';
    case 'airQualityDegraded':
      return 'cloud-outline';
    case 'systemNotice':
      return 'notifications-outline';
  }
}
