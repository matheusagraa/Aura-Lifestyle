import { motion } from 'motion/react';
import { ReactNode } from 'react';
import { cn } from '../lib/utils';

interface CardProps {
  children: ReactNode;
  className?: string;
  title?: string;
  icon?: ReactNode;
  delay?: number;
}

export function GlassCard({ children, className, title, icon, delay = 0 }: CardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.4, delay }}
      className={cn(
        "relative overflow-hidden rounded-[2.5rem] border border-brand-border bg-slate-900/40 p-6 backdrop-blur-xl",
        "shadow-2xl shadow-black/20 hover:border-slate-700 transition-all duration-500",
        className
      )}
    >
      {(title || icon) && (
        <div className="mb-6 flex items-center justify-between">
          <h3 className="text-sm font-bold uppercase tracking-widest text-slate-400">{title}</h3>
          {icon && <div className="text-slate-500">{icon}</div>}
        </div>
      )}
      {children}
    </motion.div>
  );
}

export function NeonButton({
  children,
  onClick,
  className,
  variant = 'primary',
  disabled,
  type = 'button'
}: {
  children: ReactNode;
  onClick?: () => void;
  className?: string;
  variant?: 'primary' | 'secondary' | 'outline';
  disabled?: boolean;
  type?: 'button' | 'submit' | 'reset';
}) {
  const variants = {
    primary: "bg-blue-500 text-white shadow-lg shadow-blue-500/20 hover:shadow-blue-500/40",
    secondary: "bg-purple-600 text-white shadow-lg shadow-purple-500/20 hover:shadow-purple-500/40",
    outline: "bg-slate-800/10 border border-slate-700 text-slate-300 hover:bg-slate-800",
  };

  return (
    <motion.button
      whileHover={{ scale: 1.01 }}
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      disabled={disabled}
      type={type}
      className={cn(
        "flex items-center justify-center gap-2 rounded-2xl px-6 py-2.5 text-xs font-bold uppercase tracking-wider transition-all duration-300 disabled:opacity-50",
        variants[variant],
        className
      )}
    >
      {children}
    </motion.button>
  );
}

export function ProgressBar({ value, max, color = "bg-blue-500", label }: { value: number; max: number; color?: string; label?: string }) {
  const percentage = Math.min((value / max) * 100, 100);
  
  return (
    <div className="space-y-3">
      {(label || true) && (
        <div className="flex justify-between text-[10px] font-bold uppercase tracking-[0.2em] text-slate-500">
          <span>{label}</span>
          <span>{Math.round(percentage)}%</span>
        </div>
      )}
      <div className="h-1 w-full overflow-hidden rounded-full bg-slate-800">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${percentage}%` }}
          transition={{ duration: 1.5, ease: "circOut" }}
          className={cn("h-full rounded-full", color.replace('bg-cyan', 'bg-blue'))}
        />
      </div>
    </div>
  );
}
