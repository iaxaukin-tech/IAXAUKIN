import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Lock, User, ShieldCheck, ChevronRight, Loader2, CheckSquare, Square } from 'lucide-react';

interface LoginProps {
  onLogin: () => void;
}

const TechnicalLogo = () => (
  <div className="relative group">
    <div className="absolute -inset-16 bg-brand-lime/10 blur-3xl rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-1000" />
    <motion.img 
      whileHover={{ scale: 1.05 }}
      src="https://i.ibb.co/ZDmC99g/BLANCO-removebg-preview.png" 
      alt="IA XAU KIN" 
      className="h-64 w-auto relative z-10 transition-transform duration-500"
      referrerPolicy="no-referrer"
    />
  </div>
);

export const Login = ({ onLogin }: LoginProps) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const savedUser = localStorage.getItem('xau_kin_remembered_user');
    if (savedUser) {
      setEmail(savedUser);
    }
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    // Simulated Auth Logic
    setTimeout(() => {
      const VALID_USER = "administrador";
      const VALID_PASS = "sistem@xauusd";

      if (email === VALID_USER && password === VALID_PASS) {
        if (rememberMe) {
          localStorage.setItem('xau_kin_is_logged_in', 'true');
          localStorage.setItem('xau_kin_remembered_user', email);
        }
        onLogin();
      } else {
        setError("Credenciales Inválidas. Ingrese usuario y contraseña.");
        setIsLoading(false);
      }
    }, 1500);
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center overflow-hidden">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative w-full max-w-md px-10 py-16 glass-card rounded-[3rem] shadow-premium"
      >
        <div className="flex flex-col items-center mb-12">
          <TechnicalLogo />
          <p className="text-[10px] text-slate-400 font-mono uppercase tracking-[0.4em] mt-8 font-bold">
            Portal de Acceso Cuantitativo
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-8">
          <div className="space-y-2">
            <label className="text-[10px] text-slate-400 font-bold uppercase tracking-widest block ml-1">
              Usuario Autorizado
            </label>
            <div className="relative group">
              <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none">
                <User size={16} className="text-slate-300 group-focus-within:text-brand-lime transition-colors" />
              </div>
              <input 
                type="text"
                name="username"
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-4.5 pl-14 pr-4 text-slate-900 text-sm focus:outline-none focus:border-brand-lime/50 focus:bg-white focus:ring-4 focus:ring-brand-lime/10 transition-all placeholder:text-slate-300"
                placeholder="Id de Operador"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-[10px] text-slate-400 font-bold uppercase tracking-widest block ml-1">
              Llave Digital
            </label>
            <div className="relative group">
              <div className="absolute inset-y-0 left-0 pl-5 flex items-center pointer-events-none">
                <Lock size={16} className="text-slate-300 group-focus-within:text-brand-lime transition-colors" />
              </div>
              <input 
                type="password"
                name="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-slate-50 border border-slate-100 rounded-2xl py-4.5 pl-14 pr-4 text-slate-900 text-sm focus:outline-none focus:border-brand-lime/50 focus:bg-white focus:ring-4 focus:ring-brand-lime/10 transition-all placeholder:text-slate-300"
                placeholder="••••••••"
              />
            </div>
          </div>

          <div className="flex items-center justify-between px-1">
            <button
              type="button"
              onClick={() => setRememberMe(!rememberMe)}
              className="flex items-center gap-3 group/check"
            >
              <div className={`transition-all duration-300 ${rememberMe ? 'text-brand-lime' : 'text-slate-200 group-hover/check:text-slate-300'}`}>
                {rememberMe ? <CheckSquare size={18} fill="currentColor" fillOpacity="0.1" /> : <Square size={18} />}
              </div>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Recordar Sesión</span>
            </button>
          </div>

          {error && (
            <motion.p 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-[10px] text-red-500 font-bold uppercase tracking-widest text-center bg-red-50 py-3 rounded-xl border border-red-100"
            >
              {error}
            </motion.p>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="w-full bg-slate-900 hover:bg-brand-navy text-white font-bold py-5 rounded-2xl transition-all duration-300 flex items-center justify-center gap-3 group shadow-xl shadow-slate-200 overflow-hidden relative"
          >
            {isLoading ? (
              <Loader2 className="animate-spin" size={20} />
            ) : (
              <>
                <span className="uppercase tracking-[0.2em] text-xs">Ingresar al Sistema</span>
                <ChevronRight size={18} className="group-hover:translate-x-1 transition-transform text-brand-lime" />
              </>
            )}
          </button>
        </form>

        <div className="mt-14 pt-8 border-t border-slate-50 flex items-center justify-between text-[9px] text-slate-300 font-mono uppercase tracking-widest">
          <div className="flex items-center gap-2">
            <ShieldCheck size={12} className="text-slate-200" />
            V4.0.2 Stable
          </div>
          <div className="flex items-center gap-2">
            Protocolo 256-BIT
          </div>
        </div>
      </motion.div>
    </div>
  );
};
