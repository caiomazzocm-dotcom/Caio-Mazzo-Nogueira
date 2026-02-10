import React, { useState } from 'react';
import { AppProvider } from './store';
import { AthleteView } from './components/AthleteView';
import { EditorView } from './components/EditorView';
import { UserCircle2, Clapperboard, LogOut, ArrowRight, X, ShieldCheck, ChevronRight, Zap } from 'lucide-react';

const LandingPage: React.FC<{ onSelect: (role: 'athlete' | 'editor') => void }> = ({ onSelect }) => {
  const [showPassword, setShowPassword] = useState(false);
  const [passwordInput, setPasswordInput] = useState('');
  const [error, setError] = useState(false);

  const handleEditorClick = () => {
    setShowPassword(true);
    setPasswordInput('');
    setError(false);
  };

  const verifyPassword = (e: React.FormEvent) => {
    e.preventDefault();
    // Hardcoded password for demonstration
    if (passwordInput === 'admin') {
      onSelect('editor');
    } else {
      setError(true);
    }
  };

  return (
    <div className="min-h-screen w-full bg-[#050505] text-white flex flex-col relative font-sans overflow-hidden selection:bg-[#D11241] selection:text-white">

       {/* Dynamic Background */}
       <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] bg-blue-900/20 rounded-full blur-[120px] pointer-events-none mix-blend-screen animate-pulse" style={{ animationDuration: '4s' }} />
       <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] bg-[#D11241]/20 rounded-full blur-[120px] pointer-events-none mix-blend-screen animate-pulse" style={{ animationDuration: '5s' }} />
       
       {/* Tech Grid Overlay */}
       <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:60px_60px] [mask-image:radial-gradient(ellipse_at_center,black_50%,transparent_100%)] pointer-events-none" />

       <div className="relative z-10 flex-1 flex flex-col items-center justify-center p-6 min-h-screen">
          
          {/* Hero Section */}
          <div className="text-center mb-16 relative">
             <div className="absolute -inset-10 bg-gradient-to-r from-blue-500 via-[#D11241] to-purple-500 opacity-10 blur-3xl rounded-full pointer-events-none" />
             <h1 className="relative text-7xl md:text-9xl font-black italic tracking-tighter text-white drop-shadow-2xl scale-y-90">
                ATHLETES<span className="text-transparent bg-clip-text bg-gradient-to-r from-[#D11241] to-[#ff4d73]">USA</span>
             </h1>
             <div className="flex items-center justify-center gap-4 mt-6">
                <div className="h-px w-16 bg-gradient-to-r from-transparent to-zinc-600" />
                <p className="text-zinc-400 font-bold tracking-[0.25em] text-xs uppercase flex items-center gap-2">
                   <Zap size={12} className="text-[#D11241] fill-[#D11241]" />
                   The Official Editor Suite
                   <Zap size={12} className="text-blue-500 fill-blue-500" />
                </p>
                <div className="h-px w-16 bg-gradient-to-l from-transparent to-zinc-600" />
             </div>
          </div>

          {showPassword ? (
             /* Password Modal with Glowing Border */
             <div className="w-full max-w-md relative group animate-in zoom-in-95 duration-300">
                <div className="absolute -inset-0.5 bg-gradient-to-r from-[#D11241] to-blue-600 rounded-2xl blur opacity-30 group-hover:opacity-75 transition duration-1000"></div>
                <div className="relative bg-black border border-zinc-800 rounded-2xl p-8 shadow-2xl">
                   <div className="flex justify-between items-center mb-6">
                      <div>
                         <h3 className="text-xl font-bold text-white flex items-center gap-2">
                             <ShieldCheck className="text-[#D11241]" size={20}/> Studio Access
                         </h3>
                         <p className="text-xs text-zinc-500 mt-1 font-mono">Restricted Area. Authorized Personnel Only.</p>
                      </div>
                      <button 
                        onClick={() => setShowPassword(false)} 
                        className="text-zinc-500 hover:text-white transition-colors hover:rotate-90 duration-300"
                      >
                        <X size={24} />
                      </button>
                   </div>

                   <form onSubmit={verifyPassword} className="space-y-4">
                     <div className="space-y-2">
                       <input 
                         type="password" 
                         value={passwordInput}
                         onChange={(e) => setPasswordInput(e.target.value)}
                         className={`w-full bg-zinc-900/50 border ${error ? 'border-red-500' : 'border-zinc-800 focus:border-[#D11241]'} rounded-xl px-4 py-4 text-white outline-none transition-all placeholder:text-zinc-700 font-mono tracking-widest text-center text-lg`}
                         placeholder="••••••••"
                         autoFocus
                       />
                       {error && <p className="text-red-500 text-[10px] font-mono text-center uppercase tracking-widest animate-pulse">Access Denied</p>}
                     </div>
                     <button 
                       type="submit" 
                       className="w-full bg-white hover:bg-gray-200 text-black py-4 rounded-xl font-bold uppercase tracking-wider text-sm transition-all flex items-center justify-center gap-2 hover:scale-[1.02] active:scale-[0.98]"
                     >
                        Unlock System
                     </button>
                   </form>
                </div>
             </div>
          ) : (
             /* Cool Cards Layout */
             <div className="flex flex-col md:flex-row gap-6 w-full max-w-5xl px-4">
                
                {/* ATHLETE CARD */}
                <button 
                  onClick={() => onSelect('athlete')}
                  className="flex-1 group relative h-96 rounded-3xl overflow-hidden border border-zinc-800/50 transition-all duration-500 hover:border-blue-500 hover:shadow-[0_0_80px_rgba(37,99,235,0.3)] bg-black/40 backdrop-blur-sm"
                >
                   {/* Interactive Background */}
                   <div className="absolute inset-0 bg-gradient-to-br from-blue-900/20 to-transparent opacity-50 group-hover:opacity-100 transition-opacity duration-500" />
                   <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(37,99,235,0.3),transparent_60%)] opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                   
                   <div className="absolute inset-0 flex flex-col items-center justify-center p-8 text-center z-10">
                      <div className="w-24 h-24 rounded-full bg-zinc-900 border border-zinc-800 flex items-center justify-center mb-8 group-hover:bg-blue-600 group-hover:border-blue-500 group-hover:scale-110 transition-all duration-500 shadow-xl">
                         <UserCircle2 size={48} className="text-zinc-400 group-hover:text-white transition-colors duration-500" />
                      </div>
                      <h3 className="text-4xl font-black italic text-white mb-2 uppercase tracking-tighter group-hover:tracking-normal transition-all duration-500">Athlete</h3>
                      <p className="text-zinc-500 text-sm font-medium tracking-wide max-w-[200px] group-hover:text-zinc-300 transition-colors">
                        PLAYER PORTAL
                      </p>
                      
                      <div className="mt-8 opacity-0 translate-y-8 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-500 delay-75">
                         <span className="flex items-center gap-2 text-blue-400 font-bold uppercase text-xs tracking-widest border-b border-blue-400 pb-1">
                            Enter Zone <ArrowRight size={12} />
                         </span>
                      </div>
                   </div>
                </button>

                {/* EDITOR CARD */}
                <button 
                  onClick={handleEditorClick}
                  className="flex-1 group relative h-96 rounded-3xl overflow-hidden border border-zinc-800/50 transition-all duration-500 hover:border-[#D11241] hover:shadow-[0_0_80px_rgba(209,18,65,0.3)] bg-black/40 backdrop-blur-sm"
                >
                   {/* Interactive Background */}
                   <div className="absolute inset-0 bg-gradient-to-bl from-[#D11241]/10 to-transparent opacity-50 group-hover:opacity-100 transition-opacity duration-500" />
                   <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(209,18,65,0.3),transparent_60%)] opacity-0 group-hover:opacity-100 transition-opacity duration-500" />

                   <div className="absolute inset-0 flex flex-col items-center justify-center p-8 text-center z-10">
                      <div className="w-24 h-24 rounded-full bg-zinc-900 border border-zinc-800 flex items-center justify-center mb-8 group-hover:bg-[#D11241] group-hover:border-[#D11241] group-hover:scale-110 transition-all duration-500 shadow-xl">
                         <Clapperboard size={42} className="text-zinc-400 group-hover:text-white transition-colors duration-500 ml-1" />
                      </div>
                      <h3 className="text-4xl font-black italic text-white mb-2 uppercase tracking-tighter group-hover:tracking-normal transition-all duration-500">Studio</h3>
                      <p className="text-zinc-500 text-sm font-medium tracking-wide max-w-[200px] group-hover:text-zinc-300 transition-colors">
                        PRODUCTION SUITE
                      </p>

                      <div className="mt-8 opacity-0 translate-y-8 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-500 delay-75">
                         <span className="flex items-center gap-2 text-[#D11241] font-bold uppercase text-xs tracking-widest border-b border-[#D11241] pb-1">
                            Launch Editor <ArrowRight size={12} />
                         </span>
                      </div>
                   </div>
                </button>

             </div>
          )}
          
          {/* Footer */}
          <div className="absolute bottom-8 w-full flex justify-center opacity-50 hover:opacity-100 transition-opacity duration-500">
             <div className="flex items-center gap-3 px-6 py-2 rounded-full border border-zinc-800/50 bg-black/50 backdrop-blur-md">
                <span className="h-2 w-2 rounded-full bg-green-500 animate-pulse" />
                <p className="text-[10px] text-zinc-400 uppercase tracking-widest font-mono">
                   System Online &bull; Powered by <span className="text-white font-bold">Athletes USA</span>
                </p>
             </div>
          </div>

       </div>
    </div>
  );
}

const Main: React.FC = () => {
  const [currentView, setCurrentView] = useState<'athlete' | 'editor' | null>(null);

  if (!currentView) {
     return <LandingPage onSelect={setCurrentView} />;
  }

  const handleLogout = () => setCurrentView(null);

  return (
    <div className="h-screen w-screen bg-black flex flex-col overflow-hidden">
       {currentView === 'athlete' ? (
          <div className="h-full flex flex-col relative">
             {/* Athlete Logout Overlay */}
             <div className="absolute top-6 right-8 z-50">
                <button 
                  onClick={handleLogout}
                  className="flex items-center gap-2 bg-black/50 hover:bg-[#D11241] text-white backdrop-blur-md px-4 py-2 rounded-full transition-all border border-white/10 hover:border-[#D11241] shadow-lg text-sm font-medium group"
                >
                  <LogOut size={14} className="group-hover:-translate-x-0.5 transition-transform" /> Sign Out
                </button>
             </div>
             <AthleteView />
          </div>
       ) : (
          <EditorView onLogout={handleLogout} />
       )}
    </div>
  );
};

export default function App() {
  return (
    <AppProvider>
      <Main />
    </AppProvider>
  );
}