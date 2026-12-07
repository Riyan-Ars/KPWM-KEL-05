import { AppColors } from '../../../core/theme/colors';

export type RecommendationPriority = 'high' | 'medium' | 'low';
export type RecommendationCategory = 'health' | 'indoor' | 'activity' | 'emergency';

export interface RecommendationModel {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly priority: RecommendationPriority;
  readonly category: RecommendationCategory;
  readonly iconName: string;
}

export function getRecommendationPriorityColor(priority: RecommendationPriority): string {
  switch (priority) {
    case 'high':
      return AppColors.alertOrange;
    case 'medium':
      return AppColors.statusModerate;
    case 'low':
      return AppColors.statusGood;
  }
}

export function getRecommendationPriorityLabel(priority: RecommendationPriority, isId = false): string {
  switch (priority) {
    case 'high':
      return isId ? 'Prioritas Tinggi' : 'High Priority';
    case 'medium':
      return isId ? 'Imbauan' : 'Advisory';
    case 'low':
      return isId ? 'Standar' : 'Standard';
  }
}
