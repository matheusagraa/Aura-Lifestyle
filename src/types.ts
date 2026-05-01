/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface UserProfile {
  uid: string;
  displayName: string;
  xp: number;
  level: number;
  waterGoal: number;
  calorieGoal: number;
  streak: number;
}

export interface HydrationLog {
  id: string;
  amount: number;
  timestamp: string;
}

export interface MealLog {
  id: string;
  description: string;
  calories: number;
  proteins: number;
  carbs: number;
  fats: number;
  imageUrl?: string;
  timestamp: string;
}

export interface FinancialTransaction {
  id: string;
  type: 'revenue' | 'expense';
  amount: number;
  category: string;
  description: string;
  dueDate?: string;
  status: 'paid' | 'pending';
  timestamp: string;
}

export interface MoodEntry {
  id: string;
  score: number;
  emotions: string[];
  note: string;
  timestamp: string;
}

export interface WorkoutRecord {
  id: string;
  type: string;
  duration: number;
  exercises: string[];
  difficulty: string;
  pointsEarned: number;
  timestamp: string;
}

export interface Task {
  id: string;
  title: string;
  completed: boolean;
  priority: 'low' | 'medium' | 'high';
  dueDate?: string;
  aiSuggestion?: string;
  timestamp: string;
}
