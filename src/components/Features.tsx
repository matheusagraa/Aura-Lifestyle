import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Droplet, 
  Utensils, 
  Wallet, 
  Smile, 
  Dumbbell, 
  Calendar, 
  Zap, 
  Plus, 
  Camera, 
  Mic, 
  ChevronRight,
  TrendingUp,
  Brain,
  Award,
  Clock,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, Cell
} from 'recharts';
import { GlassCard, NeonButton, ProgressBar } from './UI';
import { geminiService, AIInsight, CalorieAnalysis, TaskAnalysis } from '../services/gemini';
import { 
  UserProfile, 
  HydrationLog, 
  MealLog, 
  FinancialTransaction, 
  MoodEntry, 
  WorkoutRecord, 
  Task 
} from '../types';
import { formatCurrency, formatDate } from '../lib/utils';

// --- Dashboard ---
export function Dashboard({ user, hydration, meals, finances }: { 
  user: UserProfile, 
  hydration: HydrationLog[], 
  meals: MealLog[], 
  finances: FinancialTransaction[] 
}) {
  const dailyWater = hydration.reduce((acc, curr) => acc + curr.amount, 0);
  const dailyCalories = meals.reduce((acc, curr) => acc + curr.calories, 0);
  
  const balance = finances.reduce((acc, curr) => 
    curr.type === 'revenue' ? acc + curr.amount : acc - curr.amount, 0);

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
      <GlassCard title="Frequência Neural" icon={<Zap className="text-yellow-500" />}>
        <div className="flex items-end gap-2 mb-4">
          <span className="text-4xl font-bold tracking-tighter text-white">{user.level}</span>
          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">Rank</span>
        </div>
        <ProgressBar label="Progresso da Classe" value={user.xp % 1000} max={1000} color="bg-yellow-500" />
      </GlassCard>

      <GlassCard title="Nível de Fluido" icon={<Droplet className="text-blue-400" />}>
        <div className="flex items-end gap-2 mb-4">
          <span className="text-4xl font-bold tracking-tighter text-blue-400">{dailyWater}</span>
          <span className="text-sm font-mono text-slate-500 mb-1">/ {user.waterGoal} ml</span>
        </div>
        <ProgressBar value={dailyWater} max={user.waterGoal} color="bg-blue-500" />
      </GlassCard>

      <GlassCard title="Combustível" icon={<Utensils className="text-orange-500" />}>
        <div className="flex items-end gap-2 mb-4">
          <span className="text-4xl font-bold tracking-tighter text-white">{dailyCalories}</span>
          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1.5">kcal</span>
        </div>
        <ProgressBar value={dailyCalories} max={user.calorieGoal} color="bg-orange-500" />
      </GlassCard>

      <GlassCard title="Fluxo de Créditos" icon={<Wallet className="text-emerald-400" />}>
        <div className="flex items-end gap-2 mb-4">
          <span className={cn("text-3xl font-bold tracking-tighter", balance >= 0 ? "text-emerald-400" : "text-red-400")}>
            {formatCurrency(balance)}
          </span>
        </div>
        <div className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">
          Saldos Ativos
        </div>
      </GlassCard>
    </div>
  );
}

// --- Hydration Tracker ---
export function WaterTracker({ logs, onAdd }: { logs: HydrationLog[], onAdd: (amount: number) => void }) {
  const total = logs.reduce((acc, curr) => acc + curr.amount, 0);
  const progressData = logs.map(l => ({ time: new Date(l.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }), amount: l.amount }));

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-6">
        {[200, 300, 500, 1000].map(amt => (
          <NeonButton key={amt} onClick={() => onAdd(amt)} variant="outline" className="h-24 flex-col gap-3 rounded-[2rem] border-slate-800/40 bg-slate-900/20 active:scale-95 transition-all">
            <Droplet size={20} className="text-blue-500" />
            <span className="text-xs font-bold tracking-widest">{amt}ML</span>
          </NeonButton>
        ))}
      </div>
      
      <GlassCard title="Registro de Hidratação">
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={progressData}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.02)" vertical={false} />
              <XAxis dataKey="time" stroke="rgba(255,255,255,0.2)" fontSize={10} axisLine={false} tickLine={false} dy={10} />
              <YAxis stroke="rgba(255,255,255,0.2)" fontSize={10} axisLine={false} tickLine={false} dx={-10} />
              <Tooltip 
                contentStyle={{ backgroundColor: '#0f172a', border: '1px solid rgba(255,255,255,0.05)', borderRadius: '16px', fontSize: '12px' }}
                itemStyle={{ color: '#3b82f6' }}
                cursor={{ stroke: 'rgba(59,130,246,0.2)', strokeWidth: 1 }}
              />
              <Line 
                type="monotone" 
                dataKey="amount" 
                stroke="#3b82f6" 
                strokeWidth={4} 
                dot={{ fill: '#3b82f6', strokeWidth: 0, r: 4 }} 
                activeDot={{ r: 6, strokeWidth: 0 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </GlassCard>
    </div>
  );
}

// --- AI Food Diary ---
export function FoodDiary({ meals, onAddMeal }: { meals: MealLog[], onAddMeal: (meal: Partial<MealLog>) => void }) {
  const [analyzing, setAnalyzing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleCapture = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setAnalyzing(true);
    try {
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64 = (reader.result as string).split(',')[1];
        const analysis = await geminiService.analyzeMealImage(base64);
        onAddMeal({
          ...analysis,
          imageUrl: reader.result as string,
          timestamp: new Date().toISOString(),
        });
        setAnalyzing(false);
      };
      reader.readAsDataURL(file);
    } catch (error) {
      console.error("Meal analysis failed", error);
      setAnalyzing(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex gap-4">
        <input 
          type="file" 
          accept="image/*" 
          capture="environment" 
          className="hidden" 
          ref={fileInputRef} 
          onChange={handleCapture}
        />
        <NeonButton 
          className="flex-1 h-14" 
          onClick={() => fileInputRef.current?.click()}
          disabled={analyzing}
        >
          {analyzing ? (
            <motion.div animate={{ rotate: 360 }} transition={{ repeat: Infinity, duration: 1 }}>
              <Zap size={20} />
            </motion.div>
          ) : (
            <><Camera size={20} /> Analisar Prato</>
          )}
        </NeonButton>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <AnimatePresence>
          {meals.map((meal, idx) => (
            <GlassCard key={idx} className="group overflow-hidden p-0 border border-slate-800/50">
              {meal.imageUrl && (
                <div className="relative h-48 overflow-hidden">
                  <img src={meal.imageUrl} alt={meal.description} className="h-full w-full object-cover opacity-60 group-hover:opacity-100 group-hover:scale-105 transition-all duration-700" />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950 to-transparent" />
                </div>
              )}
              <div className="p-6">
                <h4 className="font-bold text-white mb-4 text-sm group-hover:text-blue-400 transition-colors">{meal.description}</h4>
                <div className="grid grid-cols-4 gap-2">
                  <div className="bg-slate-900/60 rounded-xl p-2.5 text-center border border-white/5">
                    <div className="text-orange-500 text-xs font-bold font-mono">{meal.calories}</div>
                    <div className="text-[8px] uppercase tracking-widest text-slate-500 font-bold mt-1">Kcal</div>
                  </div>
                  <div className="bg-slate-900/60 rounded-xl p-2.5 text-center border border-white/5">
                    <div className="text-blue-400 text-xs font-bold font-mono">{meal.proteins}g</div>
                    <div className="text-[8px] uppercase tracking-widest text-slate-500 font-bold mt-1">Prot</div>
                  </div>
                  <div className="bg-slate-900/60 rounded-xl p-2.5 text-center border border-white/5">
                    <div className="text-emerald-400 text-xs font-bold font-mono">{meal.carbs}g</div>
                    <div className="text-[8px] uppercase tracking-widest text-slate-500 font-bold mt-1">Carb</div>
                  </div>
                  <div className="bg-slate-900/60 rounded-xl p-2.5 text-center border border-white/5">
                    <div className="text-purple-400 text-xs font-bold font-mono">{meal.fats}g</div>
                    <div className="text-[8px] uppercase tracking-widest text-slate-500 font-bold mt-1">Gord</div>
                  </div>
                </div>
              </div>
            </GlassCard>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}

// --- Financial Manager ---
export function FinanceManager({ transactions, onAdd }: { transactions: FinancialTransaction[], onAdd: (t: Partial<FinancialTransaction>) => void }) {
  const [showAdd, setShowAdd] = useState(false);
  const [formData, setFormData] = useState({ amount: '', description: '', type: 'expense' as 'expense' | 'revenue', category: '', dueDate: '' });

  const totalRevenue = transactions.filter(t => t.type === 'revenue').reduce((a, b) => a + b.amount, 0);
  const totalExpenses = transactions.filter(t => t.type === 'expense').reduce((a, b) => a + b.amount, 0);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onAdd({
      ...formData,
      amount: parseFloat(formData.amount),
      status: 'pending',
      timestamp: new Date().toISOString()
    } as FinancialTransaction);
    setShowAdd(false);
    setFormData({ amount: '', description: '', type: 'expense', category: '', dueDate: '' });
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <GlassCard title="Resumo Mensal">
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={[
                { name: 'Receita', value: totalRevenue, fill: '#10b981' },
                { name: 'Despesa', value: totalExpenses, fill: '#ef4444' }
              ]}>
                <XAxis dataKey="name" stroke="rgba(255,255,255,0.4)" />
                <YAxis stroke="rgba(255,255,255,0.4)" />
                <Bar dataKey="value" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>

        <div className="space-y-4">
          <NeonButton className="w-full h-14" onClick={() => setShowAdd(true)}>
            <Plus size={20} /> Novo Registro
          </NeonButton>
          
          <div className="space-y-3 max-h-96 overflow-y-auto pr-2 custom-scrollbar">
            {transactions.map((t, idx) => (
              <div key={idx} className="flex items-center justify-between p-4 rounded-2xl bg-slate-900/40 border border-slate-800/50 group hover:border-slate-700 transition-all">
                <div className="flex items-center gap-4">
                  <div className={cn(
                    "w-10 h-10 rounded-xl flex items-center justify-center text-lg",
                    t.type === 'revenue' ? "bg-emerald-500/10 text-emerald-500" : "bg-red-500/10 text-red-500"
                  )}>
                    {t.type === 'revenue' ? '+' : '-'}
                  </div>
                  <div>
                    <div className="text-sm font-bold text-slate-200">{t.description}</div>
                    <div className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">{t.category} • {formatDate(t.timestamp)}</div>
                  </div>
                </div>
                <div className={cn("font-mono font-bold", t.type === 'revenue' ? "text-emerald-400" : "text-red-400")}>
                  {t.type === 'revenue' ? '+' : '-'}{formatCurrency(t.amount)}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <AnimatePresence>
        {showAdd && (
          <motion.div 
            initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-4"
          >
            <GlassCard title="Adicionar Transação" className="w-full max-w-md">
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-2 p-1 bg-white/5 rounded-xl">
                  {(['expense', 'revenue'] as const).map(type => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setFormData({ ...formData, type })}
                      className={cn(
                        "py-2 rounded-lg text-xs font-bold uppercase transition-all",
                        formData.type === type ? "bg-white/10 text-white" : "text-white/40"
                      )}
                    >
                      {type === 'expense' ? 'Despesa' : 'Receita'}
                    </button>
                  ))}
                </div>
                <input 
                  type="number" step="0.01" placeholder="Valor (R$)" required
                  className="w-full bg-white/5 border border-white/10 rounded-xl p-3 text-white focus:outline-none focus:border-cyan-500"
                  value={formData.amount} onChange={e => setFormData({ ...formData, amount: e.target.value })}
                />
                <input 
                  type="text" placeholder="Descrição" required
                  className="w-full bg-white/5 border border-white/10 rounded-xl p-3 text-white focus:outline-none focus:border-cyan-500"
                  value={formData.description} onChange={e => setFormData({ ...formData, description: e.target.value })}
                />
                <input 
                  type="text" placeholder="Categoria"
                  className="w-full bg-white/5 border border-white/10 rounded-xl p-3 text-white focus:outline-none focus:border-cyan-500"
                  value={formData.category} onChange={e => setFormData({ ...formData, category: e.target.value })}
                />
                <div className="flex gap-2">
                  <NeonButton type="submit" className="flex-1">Salvar</NeonButton>
                  <NeonButton type="button" variant="outline" onClick={() => setShowAdd(false)}>Cancelar</NeonButton>
                </div>
              </form>
            </GlassCard>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// --- Smart Agenda & Voice ---
export function SmartAgenda({ tasks, onAddTask, onToggleTask }: { tasks: Task[], onAddTask: (t: TaskAnalysis) => void, onToggleTask: (id: string) => void }) {
  const [isListening, setIsListening] = useState(false);
  const [voiceResult, setVoiceResult] = useState('');
  const [processing, setProcessing] = useState(false);

  const startListening = () => {
    const recognition = new (window as any).webkitSpeechRecognition();
    recognition.lang = 'pt-BR';
    recognition.onstart = () => setIsListening(true);
    recognition.onresult = (event: any) => {
      const text = event.results[0][0].transcript;
      setVoiceResult(text);
      handleVoiceSubmit(text);
    };
    recognition.onend = () => setIsListening(false);
    recognition.start();
  };

  const handleVoiceSubmit = async (text: string) => {
    setProcessing(true);
    try {
      const taskData = await geminiService.parseVoiceToTask(text);
      onAddTask(taskData);
      setVoiceResult('');
    } catch (error) {
      console.error("Voice processing failed", error);
    }
    setProcessing(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex gap-4">
        <NeonButton 
          className={cn("flex-1 h-16", isListening && "animate-pulse")}
          onClick={startListening}
          disabled={processing}
        >
          {isListening ? <div className="flex items-center gap-2 font-bold"><Mic className="text-red-500" /> Ouvindo...</div> : <><Mic size={20} /> Adicionar por Voz</>}
        </NeonButton>
      </div>

      <div className="space-y-4">
        <AnimatePresence>
          {tasks.map((task) => (
            <motion.div
              key={task.id}
              initial={{ x: -20, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: 20, opacity: 0 }}
              className={cn(
                "group relative overflow-hidden rounded-2xl border p-4 transition-all",
                task.completed ? "border-emerald-500/30 bg-emerald-500/5 opacity-60" : "border-white/10 bg-white/5"
              )}
            >
              <div className="flex items-start gap-4">
                <button onClick={() => onToggleTask(task.id)} className="mt-1 transition-transform hover:scale-110 active:scale-95">
                  {task.completed ? <CheckCircle2 className="text-emerald-500" /> : <div className="w-6 h-6 rounded-full border-2 border-slate-700" />}
                </button>
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className={cn("text-sm font-bold tracking-tight", task.completed ? "line-through text-slate-600" : "text-slate-200")}>
                      {task.title}
                    </h4>
                    <span className={cn(
                      "text-[9px] px-2 py-0.5 rounded-lg border uppercase font-bold tracking-widest",
                      task.priority === 'high' ? "border-red-500/30 bg-red-500/10 text-red-500" :
                      task.priority === 'medium' ? "border-yellow-500/30 bg-yellow-500/10 text-yellow-500" : "border-blue-500/30 bg-blue-500/10 text-blue-500"
                    )}>
                      {task.priority}
                    </span>
                  </div>
                  {task.aiSuggestion && (
                    <div className="mt-3 flex items-start gap-3 rounded-xl bg-blue-500/5 border border-blue-500/10 p-3 text-[11px] text-blue-300/60 italic leading-relaxed">
                      <Brain size={14} className="shrink-0 mt-0.5" />
                      <p>{task.aiSuggestion}</p>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
}

// --- Mood Journal ---
export function MoodJournal({ entries, onAdd }: { entries: MoodEntry[], onAdd: (e: Partial<MoodEntry>) => void }) {
  const [selectedScore, setSelectedScore] = useState(0);
  const [note, setNote] = useState('');

  const emojis = ['😔', '😐', '🙂', '🤩', '🔥'];

  const handleSubmit = () => {
    if (selectedScore === -1) return;
    onAdd({
      score: selectedScore + 1,
      note,
      timestamp: new Date().toISOString()
    });
    setSelectedScore(0);
    setNote('');
  };

  return (
    <div className="space-y-8">
      <GlassCard title="Sincronização de Humor">
        <div className="flex justify-between items-center gap-4 mb-8">
          {emojis.map((emoji, idx) => (
            <motion.button
              key={idx}
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setSelectedScore(idx)}
              className={cn(
                "w-14 h-14 flex items-center justify-center rounded-2xl border transition-all text-xl",
                selectedScore === idx 
                  ? "bg-blue-500 border-blue-400 shadow-lg shadow-blue-500/20 text-3xl" 
                  : "bg-slate-800/40 border-slate-700/50 opacity-40 hover:opacity-100"
              )}
            >
              {emoji}
            </motion.button>
          ))}
        </div>
        <textarea
          placeholder="Registre seus pensamentos neurais..."
          className="w-full bg-slate-900/20 border border-slate-800/50 rounded-2xl p-4 text-sm text-slate-300 focus:outline-none focus:border-blue-500/50 h-32 mb-4 resize-none"
          value={note}
          onChange={e => setNote(e.target.value)}
        />
        <NeonButton onClick={handleSubmit} className="w-full h-12" disabled={selectedScore === -1}>
          Transmitir Log
        </NeonButton>
      </GlassCard>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {entries.map((entry, idx) => (
          <div key={idx} className="flex items-center gap-4 p-5 rounded-[2rem] bg-slate-900/40 border border-slate-800/50">
            <div className="text-3xl drop-shadow-lg">{emojis[entry.score - 1]}</div>
            <div className="flex-1">
              <div className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-1">{formatDate(entry.timestamp)}</div>
              <p className="text-sm text-slate-300 line-clamp-2">{entry.note || "Pensamentos não registrados."}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

// --- Fitness Hub ---
export function FitnessHub({ records, onAddWorkout }: { records: WorkoutRecord[], onAddWorkout: (w: Partial<WorkoutRecord>) => void }) {
  const [loadingPlan, setLoadingPlan] = useState(false);
  const [workoutPlan, setWorkoutPlan] = useState<any>(null);

  const generatePlan = async () => {
    setLoadingPlan(true);
    try {
      const plan = await geminiService.getWorkoutPlan("Hipertrofia e Resistência", records);
      setWorkoutPlan(plan);
    } catch (error) {
      console.error("Plan generation failed", error);
    }
    setLoadingPlan(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex gap-4">
        <NeonButton className="flex-1 h-14" variant="secondary" onClick={generatePlan} disabled={loadingPlan}>
          {loadingPlan ? <Zap className="animate-pulse" /> : <><Dumbbell size={20} /> Plano IA (workout.cool)</>}
        </NeonButton>
      </div>

      <AnimatePresence>
        {workoutPlan && (
          <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}>
            <GlassCard title={workoutPlan.planName} className="border-purple-500/30">
              <div className="space-y-4 mb-6">
                {workoutPlan.exercises.map((ex: any, i: number) => (
                  <div key={i} className="flex items-center justify-between p-4 rounded-2xl bg-slate-900/40 border border-slate-800/50 group hover:border-slate-700 transition-all">
                    <div>
                      <div className="text-sm font-bold text-slate-200">{ex.name}</div>
                      <div className="text-[10px] text-slate-500 font-medium italic mt-0.5">{ex.cue}</div>
                    </div>
                    <div className="text-blue-400 font-mono font-bold text-xs">{ex.sets}x{ex.reps}</div>
                  </div>
                ))}
              </div>
              <div className="p-4 rounded-xl bg-purple-500/10 border border-purple-500/20 flex gap-3 italic text-xs text-purple-200/70">
                <Brain size={16} className="shrink-0" />
                {workoutPlan.motivationalTip}
              </div>
              <NeonButton 
                variant="secondary" 
                className="w-full mt-4"
                onClick={() => {
                  onAddWorkout({
                    type: workoutPlan.planName,
                    duration: 45,
                    difficulty: 'medium',
                    timestamp: new Date().toISOString(),
                    pointsEarned: 150
                  });
                  setWorkoutPlan(null);
                }}
              >
                Concluir Treino (+150 XP)
              </NeonButton>
            </GlassCard>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {records.map((r, i) => (
          <GlassCard key={i} title={r.type} icon={<Award className="text-yellow-400" />}>
            <div className="flex justify-between items-center text-sm">
              <span className="text-white/40">Duração</span>
              <span className="text-white">{r.duration} min</span>
            </div>
            <div className="flex justify-between items-center text-sm mt-2">
              <span className="text-white/40">XP Ganho</span>
              <span className="text-emerald-400">+{r.pointsEarned}</span>
            </div>
            <div className="text-[10px] text-white/20 mt-4 text-right italic">{formatDate(r.timestamp)}</div>
          </GlassCard>
        ))}
      </div>
    </div>
  );
}

// --- Aura Insights ---
export function AuraInsights({ insights }: { insights: AIInsight[] }) {
  if (insights.length === 0) return (
    <div className="flex flex-col items-center justify-center p-12 text-center">
      <Brain size={48} className="text-white/10 mb-4 animate-pulse" />
      <h3 className="text-xl font-medium text-white/40">Sincronizando com seus padrões...</h3>
      <p className="text-sm text-white/20">A IA está aprendendo com seus hábitos diários.</p>
    </div>
  );

  return (
    <div className="grid grid-cols-1 gap-4">
      {insights.map((insight, idx) => (
        <motion.div
          key={idx}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: idx * 0.1 }}
        >
          <GlassCard className={cn(
            "border-l-4",
            insight.priority === 'high' ? "border-l-red-500" : 
            insight.priority === 'medium' ? "border-l-yellow-500" : "border-l-cyan-500"
          )}>
            <div className="flex gap-4">
              <div className={cn(
                "p-3 rounded-2xl",
                insight.category === 'hydration' ? "bg-cyan-500/10 text-cyan-400" :
                insight.category === 'meal' ? "bg-orange-500/10 text-orange-400" :
                insight.category === 'finance' ? "bg-emerald-500/10 text-emerald-400" :
                insight.category === 'mood' ? "bg-purple-500/10 text-purple-400" :
                insight.category === 'fitness' ? "bg-red-500/10 text-red-400" : "bg-blue-500/10 text-blue-400"
              )}>
                {insight.category === 'hydration' && <Droplet />}
                {insight.category === 'meal' && <Utensils />}
                {insight.category === 'finance' && <Wallet />}
                {insight.category === 'mood' && <Smile />}
                {insight.category === 'fitness' && <Dumbbell />}
                {insight.category === 'schedule' && <Calendar />}
              </div>
              <div className="flex-1">
                <h4 className="font-bold text-white uppercase text-xs tracking-widest mb-1">{insight.title}</h4>
                <p className="text-white/70 text-sm leading-relaxed">{insight.suggestion}</p>
              </div>
            </div>
          </GlassCard>
        </motion.div>
      ))}
    </div>
  );
}

// Helper generic tooltips or simple UI parts
const cn = (...classes: any[]) => classes.filter(Boolean).join(' ');
