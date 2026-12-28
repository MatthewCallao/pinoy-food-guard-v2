/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface NutritionInfo {
  value: string;
  isHigh: boolean;
  description: string;
}

export interface OtherNutrition {
  name: string;
  value: string;
  description: string;
}

export interface Additive {
  name: string;
  type: string;
  impact: string;
}

export interface ScanHistoryItem {
  id: string;
  productName: string;
  healthScore: number;
  timestamp: number;
}

export interface Badge {
  id: string;
  name: string;
  description: string;
  icon: string;
  unlockedAt: number;
}

export interface UserStats {
  xp: number;
  level: number;
  streak: number;
  lastScanDate: string | null;
  totalScans: number;
  badges: Badge[];
}

export type HealthMode = 'General' | 'Hypertension' | 'Diabetic';

export interface FoodFlag {
  ingredient: string;
  reason: string;
}

export interface FoodAnalysis {
  productName: string;
  healthScore: number;
  status: 'Healthy' | 'Moderate' | 'Caution';
  summary: string;
  ingredientsFound: string[];
  flags: FoodFlag[];
  pinoyAdvice: string;
  healthierAlternative: string;
}
