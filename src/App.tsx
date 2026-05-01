/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Zap, 
  Droplet, 
  Utensils, 
  Wallet, 
  Smile, 
  Dumbbell, 
  Calendar, 
  Brain,
  LayoutDashboard,
  LogOut,
  LogIn
} from 'lucide-react';
import { 
  onSnapshot, 
  collection, 
  doc, 
  setDoc, 
  addDoc, 
  updateDoc, 
  query, 
  orderBy,
  getDocFromServer
} from 'firebase/firestore';
import { onAuthStateChanged, User as FirebaseUser } from 'firebase/auth';
import { 
  Dashboard, 
  WaterTracker, 
  FoodDiary, 
  FinanceManager, 
  SmartAgenda,
  MoodJournal,
  FitnessHub,
  AuraInsights
} from './components/Features';
import { 
  UserProfile, 
  HydrationLog, 
  MealLog, 
  FinancialTransaction, 
  MoodEntry, 
  WorkoutRecord, 
  Task 
} from './types';
import { geminiService, AIInsight } from './services/gemini';
import { cn } from './lib/utils';
import { auth, db, loginWithGoogle, logout, handleFirestoreError, OperationType } from './lib/firebase';
import { NeonButton, GlassCard } from './components/UI';

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [currentUser, setCurrentUser] = useState<FirebaseUser | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  const [hydration, setHydration] = useState<HydrationLog[]>([]);
  const [meals, setMeals] = useState<MealLog[]>([]);
  const [finances, setFinances] = useState<FinancialTransaction[]>([]);
  const [moods, setMoods] = useState<MoodEntry[]>([]);
  const [workouts, setWorkouts] = useState<WorkoutRecord[]>([]);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [insights, setInsights] = useState<AIInsight[]>([]);

  // Auth Listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      setAuthLoading(false);
      
      if (user) {
        // Test connection
        try {
          await getDocFromServer(doc(db, 'test', 'connection'));
        } catch (e) {}

        // Ensure user profile exists
        const userDoc = doc(db, 'users', user.uid);
        onSnapshot(userDoc, (snap) => {
          if (snap.exists()) {
            setUserProfile(snap.data() as UserProfile);
          } else {
            const initialProfile: UserProfile = {
              uid: user.uid,
              displayName: user.displayName || 'Explorador Aura',
              xp: 0,
              level: 1,
              waterGoal: 2100,
              calorieGoal: 2500,
              streak: 1
            };
            setDoc(userDoc, initialProfile).catch(e => handleFirestoreError(e, OperationType.WRITE, `users/${user.uid}`));
          }
        }, (e) => handleFirestoreError(e, OperationType.GET, `users/${user.uid}`));
      }
    });
    return unsubscribe;
  }, []);

  // Data Listeners
  useEffect(() => {
    if (!currentUser) return;

    const listeners = [
      onSnapshot(query(collection(db, `users/${currentUser.uid}/hydration`), orderBy('timestamp', 'desc')), 
        (s) => setHydration(s.docs.map(d => ({ id: d.id, ...d.data() } as HydrationLog))),
        (e) => handleFirestoreError(e, OperationType.LIST, `users/${currentUser.uid}/hydration`)),
      
      onSnapshot(query(collection(db, `users/${currentUser.uid}/meals`), orderBy('timestamp', 'desc')), 
        (s) => setMeals(s.docs.map(d => ({ id: d.id, ...d.data() } as MealLog))),
        (e) => handleFirestoreError(e, OperationType.LIST, `users/${currentUser.uid}/meals`)),

      onSnapshot(query(collection(db, `users/${currentUser.uid}/finances`), orderBy('timestamp', 'desc')), 
        (s) => setFinances(s.docs.map(d => ({ id: d.id, ...d.data() } as FinancialTransaction))),
        (e) => handleFirestoreError(e, OperationType.LIST, `users/${currentUser.uid}/finances`)),

      onSnapshot(query(collection(db, `users/${currentUser.uid}/moods`), orderBy('timestamp', 'desc')), 
        (s) => setMoods(s.docs.map(d => ({ id: d.id, ...d.data() } as MoodEntry))),
        (e) => handleFirestoreError(e, OperationType.LIST, `users/${currentUser.uid}/moods`)),

      onSnapshot(query(collection(db, `users/${currentUser.uid}/workouts`), orderBy('timestamp', 'desc')), 
        (s) => setWorkouts(s.docs.map(d => ({ id: d.id, ...d.data() } as WorkoutRecord))),
        (e) => handleFirestoreError(e, OperationType.LIST, `users/${currentUser.uid}/workouts`)),

      onSnapshot(query(collection(db, `users/${currentUser.uid}/tasks`), orderBy('timestamp', 'desc')), 
        (s) => setTasks(s.docs.map(d => ({ id: d.id, ...d.data() } as Task))),
        (e) => handleFirestoreError(e, OperationType.LIST, `users/${currentUser.uid}/tasks`)),
    ];

    return () => listeners.forEach(l => l());
  }, [currentUser]);

  // AI Insights Listener
  useEffect(() => {
    if (!currentUser || !userProfile) return;
    
    const fetchInsights = async () => {
      try {
        const data = { user: userProfile, hydration, meals, finances, moods, workouts, tasks };
        const newInsights = await geminiService.getProactiveInsights(data);
        setInsights(newInsights);
      } catch (error) {
        console.error("AI Insights error", error);
      }
    };

    const timeout = setTimeout(fetchInsights, 2000);
    return () => clearTimeout(timeout);
  }, [hydration.length, meals.length, finances.length, moods.length, workouts.length, tasks.length, userProfile?.xp]);

  const addXP = async (amount: number) => {
    if (!currentUser || !userProfile) return;
    try {
      const newXP = userProfile.xp + amount;
      const newLevel = Math.floor(newXP / 1000) + 1;
      await updateDoc(doc(db, 'users', currentUser.uid), { xp: newXP, level: newLevel });
    } catch (e) {
      handleFirestoreError(e, OperationType.UPDATE, `users/${currentUser.uid}`);
    }
  };

  const tabs = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'hydration', label: 'Água', icon: Droplet },
    { id: 'meals', label: 'Nutrição', icon: Utensils },
    { id: 'finances', label: 'Finanças', icon: Wallet },
    { id: 'mood', label: 'Humor', icon: Smile },
    { id: 'fitness', label: 'Fitness', icon: Dumbbell },
    { id: 'agenda', label: 'Agenda', icon: Calendar },
    { id: 'insights', label: 'Aura AI', icon: Brain },
  ];

  if (authLoading) return (
    <div className="min-h-screen bg-[#050505] flex items-center justify-center">
      <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1.5, ease: "linear" }}>
        <Zap className="text-cyan-500 w-12 h-12" />
      </motion.div>
    </div>
  );

  if (!currentUser) return (
    <div className="min-h-screen bg-[#050505] flex items-center justify-center p-4">
      <div className="fixed inset-0 -z-10 overflow-hidden">
        <div className="absolute top-[-10%] left-[-10%] h-[40%] w-[40%] rounded-full bg-cyan-500/10 blur-[120px]" />
        <div className="absolute bottom-[0%] right-[0%] h-[30%] w-[30%] rounded-full bg-purple-500/10 blur-[120px]" />
      </div>

      <GlassCard className="w-full max-w-lg text-center p-12 space-y-8">
        <div className="relative inline-block">
          <div className="absolute inset-0 bg-cyan-500 blur-2xl opacity-20 rounded-full" />
          <Zap size={64} className="text-cyan-400 relative" />
        </div>
        <div className="space-y-4">
          <h1 className="text-4xl font-bold tracking-tighter">BEM-VINDO AO <span className="text-white">AURA</span></h1>
          <p className="text-white/40 text-lg leading-relaxed">
            O seu sistema operacional de vida gamificado e alimentado por inteligência artificial.
          </p>
        </div>
        <NeonButton onClick={loginWithGoogle} className="w-full h-16 text-lg">
          <LogIn size={24} /> Entrar com Google
        </NeonButton>
        <div className="text-[10px] text-white/20 uppercase tracking-[0.2em]">Sincronização Neural Ativa</div>
      </GlassCard>
    </div>
  );

  return (
    <div className="min-h-screen bg-brand-bg text-slate-100 selection:bg-blue-500/30 pb-24 lg:pb-0 font-sans">
      <div className="fixed inset-0 -z-10 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] h-[50%] w-[50%] rounded-full bg-blue-500/5 blur-[120px]" />
        <div className="absolute bottom-[0%] right-[0%] h-[40%] w-[40%] rounded-full bg-purple-500/5 blur-[120px]" />
      </div>

      <div className="mx-auto max-w-7xl px-4 py-8 lg:px-8">
        <header className="mb-10 flex flex-col sm:flex-row items-center justify-between gap-8">
          <div className="flex items-center gap-5">
            <div className="relative group">
              <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-blue-500 to-purple-600 blur-xl opacity-20 group-hover:opacity-40 transition-opacity" />
              <div className="relative flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-tr from-blue-500 to-purple-600 shadow-lg shadow-blue-500/20 text-white">
                <Zap size={28} />
              </div>
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400">
                Nexus OS <span className="text-[10px] font-mono text-blue-400 border border-blue-400/30 px-2 py-0.5 rounded ml-2">AI CORE v2.4</span>
              </h1>
              <p className="text-slate-500 text-xs italic mt-1 italic opacity-80">"Aprendendo com seus hábitos... Otimização em 94%"</p>
            </div>
          </div>

          <div className="flex items-center gap-6">
            <div className="text-right hidden sm:block">
              <div className="text-[10px] uppercase tracking-[0.2em] text-slate-500 mb-2 font-bold">
                Level {userProfile?.level || 1} Trailblazer
              </div>
              <div className="w-48 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: `${(userProfile?.xp || 0) % 1000 / 10}%` }}
                  className="h-full bg-gradient-to-r from-blue-400 to-cyan-300 shadow-[0_0_8px_rgba(59,130,246,0.5)]" 
                />
              </div>
            </div>
            <div className="flex items-center gap-3 p-1.5 pr-4 rounded-2xl bg-slate-900/40 border border-slate-800/50">
              <div className="h-10 w-10 rounded-xl overflow-hidden border border-white/10">
                <img src={currentUser.photoURL || ''} alt="" className="h-full w-full object-cover" />
              </div>
              <div className="text-xs font-bold text-yellow-500">{(userProfile?.xp || 0).toLocaleString()} XP</div>
              <button 
                onClick={logout}
                className="ml-2 p-2 rounded-xl hover:bg-white/5 text-slate-500 hover:text-red-400 transition-colors"
              >
                <LogOut size={16} />
              </button>
            </div>
          </div>
        </header>

        <div className="flex flex-col lg:flex-row gap-10">
          <nav className="fixed bottom-0 left-0 right-0 z-40 bg-brand-bg/80 backdrop-blur-2xl border-t border-slate-800/50 p-4 lg:relative lg:bg-transparent lg:border-none lg:p-0 flex lg:flex-col gap-1 overflow-x-auto lg:w-64 shrink-0 no-scrollbar">
            {tabs.map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={cn(
                  "flex items-center gap-3 px-5 py-3.5 rounded-2xl transition-all whitespace-nowrap group",
                  activeTab === tab.id 
                    ? "bg-blue-500/10 text-blue-400 border border-blue-500/20 shadow-[0_0_15px_rgba(59,130,246,0.1)]" 
                    : "text-slate-500 hover:text-slate-300 hover:bg-slate-800/50 border border-transparent"
                )}
              >
                <tab.icon size={18} className={cn("transition-colors", activeTab === tab.id ? "text-blue-400" : "group-hover:text-slate-300")} />
                <span className="text-xs font-bold uppercase tracking-widest">{tab.label}</span>
              </button>
            ))}
          </nav>

          <main className="flex-1 min-w-0">
            <AnimatePresence mode="wait">
              {userProfile && (
                <motion.div
                  key={activeTab}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.3 }}
                >
                  {activeTab === 'dashboard' && <Dashboard user={userProfile} hydration={hydration} meals={meals} finances={finances} />}
                  {activeTab === 'hydration' && (
                    <WaterTracker 
                      logs={hydration} 
                      onAdd={async (amount) => {
                        try {
                          await addDoc(collection(db, `users/${currentUser.uid}/hydration`), { amount, timestamp: new Date().toISOString() });
                          addXP(10);
                        } catch (e) { handleFirestoreError(e, OperationType.WRITE, `users/${currentUser.uid}/hydration`); }
                      }} 
                    />
                  )}
                  {activeTab === 'meals' && (
                    <FoodDiary 
                      meals={meals} 
                      onAddMeal={async (meal) => {
                        try {
                          await addDoc(collection(db, `users/${currentUser.uid}/meals`), { ...meal, timestamp: new Date().toISOString() });
                          addXP(50);
                        } catch (e) { handleFirestoreError(e, OperationType.WRITE, `users/${currentUser.uid}/meals`); }
                      }} 
                    />
                  )}
                  {activeTab === 'finances' && (
                    <FinanceManager 
                      transactions={finances} 
                      onAdd={async (t) => {
                        try {
                          await addDoc(collection(db, `users/${currentUser.uid}/finances`), { ...t, timestamp: new Date().toISOString() });
                          addXP(20);
                        } catch (e) { handleFirestoreError(e, OperationType.WRITE, `users/${currentUser.uid}/finances`); }
                      }} 
                    />
                  )}
                  {activeTab === 'mood' && (
                    <MoodJournal 
                      entries={moods} 
                      onAdd={async (e) => {
                        try {
                          await addDoc(collection(db, `users/${currentUser.uid}/moods`), { ...e, timestamp: new Date().toISOString() });
                          addXP(30);
                        } catch (err) { handleFirestoreError(err, OperationType.WRITE, `users/${currentUser.uid}/moods`); }
                      }} 
                    />
                  )}
                  {activeTab === 'fitness' && (
                    <FitnessHub 
                      records={workouts} 
                      onAddWorkout={async (w) => {
                        try {
                          await addDoc(collection(db, `users/${currentUser.uid}/workouts`), { ...w, timestamp: new Date().toISOString() });
                          addXP(w.pointsEarned || 100);
                        } catch (e) { handleFirestoreError(e, OperationType.WRITE, `users/${currentUser.uid}/workouts`); }
                      }} 
                    />
                  )}
                  {activeTab === 'agenda' && (
                    <SmartAgenda 
                      tasks={tasks} 
                      onAddTask={async (t) => {
                        try {
                          await addDoc(collection(db, `users/${currentUser.uid}/tasks`), { ...t, completed: false, timestamp: new Date().toISOString() });
                          addXP(15);
                        } catch (e) { handleFirestoreError(e, OperationType.WRITE, `users/${currentUser.uid}/tasks`); }
                      }}
                      onToggleTask={async (id) => {
                        try {
                          const taskRef = doc(db, `users/${currentUser.uid}/tasks`, id);
                          const task = tasks.find(t => t.id === id);
                          if (task) {
                            await updateDoc(taskRef, { completed: !task.completed });
                            addXP(25);
                          }
                        } catch (e) { handleFirestoreError(e, OperationType.WRITE, `users/${currentUser.uid}/tasks/${id}`); }
                      }}
                    />
                  )}
                  {activeTab === 'insights' && <AuraInsights insights={insights} />}
                </motion.div>
              )}
            </AnimatePresence>
          </main>
        </div>
      </div>
    </div>
  );
}
