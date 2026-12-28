/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { FoodAnalysis, HealthMode } from "../types";

export async function analyzeFoodLabel(base64Image: string, mimeType: string, mode: HealthMode): Promise<FoodAnalysis> {
  const response = await fetch('/api/analyze-food', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ base64Image, mimeType, mode }),
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(data?.error || `Analysis request failed (${response.status})`);
  }

  return data as FoodAnalysis;
}
