import React, { useState, useEffect } from 'react';
import { 
  Calendar, Users, Plus, Save, History, UserX, 
  CheckCircle2, AlertCircle, Loader2, ChevronRight, 
  ChevronLeft, Sparkles, LayoutDashboard, Database,
  GraduationCap
} from 'lucide-react';
import axios from 'axios';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { TimetableData, AffectedSlot, SavedTimetable } from './types';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export default function App() {
  const [teachers, setTeachers] = useState('Dr. Smith, Prof. Johnson, Dr. Williams, Prof. Brown, Dr. Jones, Prof. Garcia');
  const [periodsPerDay, setPeriodsPerDay] = useState(6);
  const [classes, setClasses] = useState('CSE1, CSE2, CSE3');
  
  const [timetable, setTimetable] = useState<TimetableData | null>(null);
  const [loading, setLoading] = useState(false);
  const [globalLoading, setGlobalLoading] = useState(true);
  
  const [activeTab, setActiveTab] = useState<'generate' | 'view' | 'history' | 'absent'>('generate');
  const [savedTimetables, setSavedTimetables] = useState<SavedTimetable[]>([]);
  
  const [absentTeacher, setAbsentTeacher] = useState('');
  const [affectedSlots, setAffectedSlots] = useState<AffectedSlot[]>([]);
  const [currentDayIndex, setCurrentDayIndex] = useState(0);
  
  const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

  // Simulate initial app boot sequence for a premium feel
  useEffect(() => {
    setTimeout(() => {
      fetchHistory();
      setGlobalLoading(false);
    }, 1200);
  }, []);

  const fetchHistory = async () => {
    try {
      const response = await axios.get('/api/get');
      setSavedTimetables(response.data.data || []);
    } catch (error) {
      console.error("Error fetching history:", error);
    }
  };

  const generateTimetable = async () => {
    if (!teachers.trim() || !classes.trim()) {
      alert("Please enter both teachers and target classes.");
      return;
    }
    setLoading(true);
    try {
      const response = await axios.post('/api/generate', {
        teachers,
        periodsPerDay,
        classes: classes.split(',').map(c => c.trim()).filter(Boolean)
      });
      setTimetable(response.data.timetable);
      setActiveTab('view');
    } catch (error) {
      console.error("Error generating timetable:", error);
    } finally {
      setLoading(false);
    }
  };

  const saveTimetable = async () => {
    if (!timetable) return;
    setLoading(true);
    try {
      await axios.post('/api/save', { timetable });
      await fetchHistory();
      // Optional: replace with a stunning custom toast notification instead of alert later
      alert("✨ Timetable secured in the cloud!");
    } catch (error: any) {
      console.error("Error saving timetable:", error);
      alert(error?.response?.data?.error || "Failed to save. Ensure database config is correct.");
    } finally {
      setLoading(false);
    }
  };

  const checkAbsentTeacher = async () => {
    if (!timetable || !absentTeacher) return;
    setLoading(true);
    try {
      const response = await axios.post('/api/absent', {
        timetable,
        absentTeacher,
        teachers
      });
      setAffectedSlots(response.data.affectedSlots);
      setActiveTab('absent');
    } catch (error) {
      console.error("Error checking absent teacher:", error);
    } finally {
      setLoading(false);
    }
  };

  if (globalLoading) {
    return (
      <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center">
        <div className="relative">
          <div className="absolute inset-0 bg-indigo-500 blur-[50px] opacity-20 rounded-full animate-pulse"></div>
          <Sparkles className="w-16 h-16 text-indigo-400 animate-bounce relative z-10" />
        </div>
        <h2 className="mt-8 text-2xl font-serif text-white tracking-widest uppercase animate-pulse">Loading AI Core</h2>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 font-sans relative overflow-hidden text-slate-200">
      {/* Dynamic Background Effects */}
      <div className="fixed top-0 left-0 w-full h-full pointer-events-none overflow-hidden -z-10">
        <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] rounded-full bg-indigo-600/20 blur-[120px] animate-float"></div>
        <div className="absolute bottom-[-20%] right-[-10%] w-[60%] h-[60%] rounded-full bg-cyan-600/20 blur-[150px] animate-float-delayed"></div>
      </div>

      {/* Modern NavBar */}
      <header className="sticky top-0 z-50 border-b border-white/5 bg-slate-950/50 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-4 group cursor-pointer">
            <div className="p-2.5 bg-indigo-500/10 rounded-xl border border-indigo-500/20 group-hover:bg-indigo-500/20 transition-all duration-300">
              <Calendar className="w-6 h-6 text-indigo-400" />
            </div>
            <div>
              <h1 className="text-xl font-bold font-serif tracking-tight text-white flex items-center gap-2">
                Timetable<span className="text-gradient">AI.</span>
              </h1>
            </div>
          </div>
          
          <nav className="hidden md:flex bg-white/5 p-1.5 rounded-2xl border border-white/10 backdrop-blur-md">
            {[
              { id: 'generate', label: 'Generator', icon: Sparkles },
              { id: 'view', label: 'Schedule', icon: LayoutDashboard },
              { id: 'absent', label: 'Absences', icon: UserX },
              { id: 'history', label: 'Archives', icon: Database },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={cn(
                  "flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium transition-all duration-300",
                  activeTab === tab.id 
                    ? "bg-white/10 text-white shadow-lg" 
                    : "text-slate-400 hover:text-white hover:bg-white/5"
                )}
              >
                <tab.icon className={cn("w-4 h-4", activeTab === tab.id && "text-indigo-400")} />
                {tab.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-4">
            <div className="w-10 h-10 rounded-full border border-white/10 bg-white/5 flex items-center justify-center overflow-hidden">
               <GraduationCap className="w-5 h-5 text-indigo-300" />
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-6 py-12 relative z-10 min-h-[calc(100vh-160px)]">
        
        {/* Generator Tab */}
        {activeTab === 'generate' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center animate-in fade-in slide-in-from-bottom-8 duration-700">
            <div className="space-y-8">
              <div>
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 text-xs font-semibold uppercase tracking-wider mb-6">
                  <Sparkles className="w-3.5 h-3.5" />
                  AI Powered Generation
                </div>
                <h2 className="text-5xl lg:text-6xl font-serif text-white leading-tight mb-6">
                  Forge perfect <br/>
                  <span className="text-gradient">schedules instantly.</span>
                </h2>
                <p className="text-lg text-slate-400 max-w-lg leading-relaxed">
                  Input your institutional constraints and let our greedy conflict resolution algorithm craft a pristine, clash-free timetable.
                </p>
              </div>

              <div className="glass-panel p-8 space-y-6">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-2 pl-1 flex items-center gap-2">
                    <Users className="w-4 h-4 text-indigo-400" />
                    Faculty Roster
                  </label>
                  <textarea
                    value={teachers}
                    onChange={(e) => setTeachers(e.target.value)}
                    className="glass-input min-h-[100px] resize-none"
                    placeholder="e.g. Dr. Ada Lovelace, Alan Turing..."
                  />
                </div>

                <div className="grid grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-2 pl-1 flex items-center gap-2">
                      <LayoutDashboard className="w-4 h-4 text-indigo-400" />
                      Daily Periods
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={12}
                      value={periodsPerDay}
                      onChange={(e) => setPeriodsPerDay(parseInt(e.target.value) || 6)}
                      className="glass-input"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-2 pl-1 flex items-center gap-2">
                      <GraduationCap className="w-4 h-4 text-indigo-400" />
                      Target Cohorts
                    </label>
                    <input
                      type="text"
                      value={classes}
                      onChange={(e) => setClasses(e.target.value)}
                      className="glass-input"
                      placeholder="e.g. CSE1, CSE2"
                    />
                  </div>
                </div>

                <button
                  onClick={generateTimetable}
                  disabled={loading}
                  className="glass-button-primary w-full mt-4"
                >
                  {loading ? <Loader2 className="animate-spin w-5 h-5" /> : <Sparkles className="w-5 h-5" />}
                  Synthesize Core Timetable
                </button>
              </div>
            </div>

            <div className="hidden lg:flex justify-center relative">
               <div className="absolute inset-0 bg-gradient-to-tr from-indigo-500/20 to-cyan-500/20 rounded-[3rem] blur-3xl"></div>
               <div className="relative glass-panel p-8 border border-white/20 shadow-2xl skew-y-[-2deg] transform hover:skew-y-0 transition-transform duration-700 w-full max-w-md">
                 <div className="flex justify-between items-center mb-6">
                    <div className="w-12 h-4 rounded-full bg-slate-800"></div>
                    <div className="w-8 h-8 rounded-full bg-white/5 flex items-center justify-center">
                       <Calendar className="w-4 h-4 opacity-50" />
                    </div>
                 </div>
                 <div className="space-y-4">
                   {[1, 2, 3, 4].map(i => (
                     <div key={i} className="flex gap-4">
                        <div className="w-1/3 h-12 bg-white/5 rounded-xl border border-white/5"></div>
                        <div className="w-2/3 h-12 bg-gradient-to-r from-indigo-500/10 to-transparent rounded-xl border border-indigo-500/20"></div>
                     </div>
                   ))}
                 </div>
                 <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-slate-950/80 backdrop-blur-md px-6 py-3 rounded-full border border-indigo-500/50 shadow-[0_0_30px_rgba(99,102,241,0.5)]">
                    <p className="font-serif italic text-indigo-200">Awaiting Input</p>
                 </div>
               </div>
            </div>
          </div>
        )}

        {/* View Tab */}
        {activeTab === 'view' && (
          <div className="animate-in fade-in slide-in-from-bottom-8 duration-700">
            {!timetable ? (
              <div className="glass-panel p-20 flex flex-col items-center text-center justify-center border-dashed border-2 border-slate-700 bg-transparent">
                <div className="p-6 bg-slate-800/50 rounded-full mb-6 relative">
                   <div className="absolute inset-0 border border-indigo-500/30 rounded-full animate-ping"></div>
                   <AlertCircle className="w-12 h-12 text-slate-400" />
                </div>
                <h3 className="text-2xl font-serif text-white mb-2">No active matrix</h3>
                <p className="text-slate-400">Navigate to the Generator to synthesize a new timetable.</p>
                <button 
                  onClick={() => setActiveTab('generate')}
                  className="mt-8 text-indigo-400 hover:text-indigo-300 font-medium hover:underline"
                >
                  Return to Generator &rarr;
                </button>
              </div>
            ) : (
              <div className="space-y-8">
                <div className="flex flex-col md:flex-row md:justify-between md:items-end gap-6">
                  <div>
                    <h2 className="text-5xl font-serif text-white mb-2">{days[currentDayIndex]}</h2>
                    <p className="text-indigo-400 font-medium tracking-wide flex items-center gap-2">
                      <Calendar className="w-4 h-4" /> Weekly Master Schedule
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="flex glass-panel rounded-xl overflow-hidden p-1 shadow-none border border-white/10 bg-slate-900/50">
                      <button 
                        onClick={() => setCurrentDayIndex(prev => Math.max(0, prev - 1))}
                        className="p-2 hover:bg-white/10 rounded-lg transition-colors"
                        disabled={currentDayIndex === 0}
                      >
                        <ChevronLeft className="w-5 h-5" />
                      </button>
                      <div className="px-4 py-2 border-x border-white/10 text-sm font-medium flex items-center">
                        {days[currentDayIndex].slice(0,3)}
                      </div>
                      <button 
                        onClick={() => setCurrentDayIndex(prev => Math.min(days.length - 1, prev + 1))}
                        className="p-2 hover:bg-white/10 rounded-lg transition-colors"
                        disabled={currentDayIndex === days.length - 1}
                      >
                        <ChevronRight className="w-5 h-5" />
                      </button>
                    </div>
                    <button
                      onClick={saveTimetable}
                      disabled={loading}
                      className="glass-button-primary"
                    >
                      {loading ? <Loader2 className="animate-spin w-4 h-4" /> : <Save className="w-4 h-4" />}
                      Snapshot to Cloud
                    </button>
                  </div>
                </div>

                <div className="glass-panel overflow-hidden border border-white/10 shadow-[0_8px_32px_rgba(0,0,0,0.5)]">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse min-w-[800px]">
                      <thead>
                        <tr className="border-b border-white/10 bg-slate-900/80 backdrop-blur-md">
                          <th className="p-5 border-r border-white/10 text-xs font-semibold uppercase tracking-wider text-slate-400 w-48">
                            Class / Period
                          </th>
                          {Array.from({ length: periodsPerDay }).map((_, i) => (
                            <th key={i} className="p-5 text-xs font-semibold uppercase tracking-wider text-center text-indigo-300">
                              Period <span className="text-white text-base block mt-1">{i + 1}</span>
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {classes.split(',').map(c => c.trim()).filter(Boolean).map((className, idx) => (
                          <tr key={className} className="border-b border-white/5 transition-colors group hover:bg-white/[0.02]">
                            <td className="p-5 border-r border-white/10 font-medium text-white bg-slate-900/30">
                              {className}
                            </td>
                            {Array.from({ length: periodsPerDay }).map((_, i) => {
                              const cellTeacher = timetable[days[currentDayIndex]]?.[i + 1]?.[className] || "-";
                              const isFree = cellTeacher === "Free" || cellTeacher === "-";
                              return (
                                <td key={i} className="p-3 text-center relative">
                                  <div className={cn(
                                    "py-3 px-2 rounded-lg text-sm font-medium transition-all duration-300",
                                    isFree 
                                      ? "text-slate-500 group-hover:bg-slate-800/50" 
                                      : "bg-indigo-500/10 text-indigo-100 border border-indigo-500/20 group-hover:border-indigo-500/50 shadow-inner"
                                  )}>
                                    {cellTeacher}
                                  </div>
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="mt-8 glass-panel border border-rose-500/20 bg-gradient-to-r from-rose-500/5 to-transparent p-6">
                  <div className="flex flex-col md:flex-row gap-6 items-center">
                    <div className="flex-1">
                      <h3 className="text-lg font-serif text-white flex items-center gap-2 mb-1">
                        <AlertCircle className="w-5 h-5 text-rose-400" />
                        Absence Simulator
                      </h3>
                      <p className="text-sm text-slate-400">Calculate cascading impact of a faculty absence across the master schedule.</p>
                    </div>
                    <div className="flex w-full md:w-[400px] gap-3">
                      <select 
                        value={absentTeacher}
                        onChange={(e) => setAbsentTeacher(e.target.value)}
                        className="glass-input bg-slate-950 flex-1 border-rose-500/30 focus:ring-rose-500/50"
                      >
                        <option value="" className="bg-slate-900">Select reporting absentee...</option>
                        {teachers.split(",").map(t => t.trim()).filter(Boolean).map(t => (
                          <option key={t} value={t} className="bg-slate-900">{t}</option>
                        ))}
                      </select>
                      <button 
                        onClick={checkAbsentTeacher}
                        className="glass-button bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 border border-rose-500/50"
                      >
                        Simulate
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Absentee Tab */}
        {activeTab === 'absent' && (
          <div className="animate-in fade-in slide-in-from-bottom-8 duration-700">
            <h2 className="text-4xl font-serif text-white mb-2">Impact Analysis</h2>
            <p className="text-slate-400 mb-8 flex items-center gap-2">
              <UserX className="w-5 h-5 text-rose-400" /> Target Faculty: <span className="text-white font-medium px-3 py-1 bg-white/10 rounded-full">{absentTeacher || 'None selected'}</span>
            </p>
            
            {affectedSlots.length === 0 ? (
              <div className="glass-panel p-20 border-dashed border-2 border-slate-700 bg-transparent text-center flex flex-col items-center">
                <CheckCircle2 className="w-16 h-16 text-emerald-400 mb-6 drop-shadow-[0_0_15px_rgba(52,211,153,0.5)]" />
                <p className="text-xl font-serif text-white mb-2">Systems Nominal</p>
                <p className="text-slate-400">No compromised slots detected or no absentee reported.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {affectedSlots.map((slot, idx) => (
                  <div key={idx} className="glass-panel p-6 border-l-4 border-l-rose-500 bg-gradient-to-br from-white/5 to-transparent relative overflow-hidden group hover:-translate-y-1 transition-transform duration-300">
                    <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none group-hover:scale-110 transition-transform duration-500">
                      <AlertCircle className="w-24 h-24" />
                    </div>
                    
                    <div className="flex justify-between items-start mb-6">
                      <div>
                        <span className="inline-block px-2.5 py-1 rounded bg-slate-800 text-xs font-semibold uppercase tracking-wider text-rose-300 mb-3 border border-slate-700">
                          {slot.day}
                        </span>
                        <h4 className="text-2xl font-serif text-white">{slot.className}</h4>
                      </div>
                      <div className="flex flex-col items-end">
                        <span className="text-xs text-slate-400 uppercase font-semibold">Period</span>
                        <span className="text-xl font-bold text-white">{slot.period}</span>
                      </div>
                    </div>
                    
                    <div className="pt-6 border-t border-white/10">
                      <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">Available Substitutes</p>
                      <div className="flex flex-wrap gap-2">
                        {slot.freeTeachers.length > 0 ? (
                          slot.freeTeachers.map(t => (
                            <span key={t} className="text-xs font-medium px-3 py-1.5 rounded-lg bg-emerald-500/10 text-emerald-300 border border-emerald-500/20">
                              {t}
                            </span>
                          ))
                        ) : (
                          <span className="text-xs px-3 py-1.5 rounded-lg bg-rose-500/10 text-rose-300 border border-rose-500/20 w-full text-center">
                            Critical Alert: No substitutes available
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* History Tab */}
        {activeTab === 'history' && (
          <div className="animate-in fade-in slide-in-from-bottom-8 duration-700">
            <h2 className="text-4xl font-serif text-white mb-2">Data Archives</h2>
            <p className="text-slate-400 mb-8">Restore previous AI-synthesized schedules from the secure cloud.</p>
            
            {savedTimetables.length === 0 ? (
              <div className="glass-panel p-20 border-dashed border-2 border-slate-700 bg-transparent text-center flex flex-col items-center">
                <Database className="w-16 h-16 text-slate-500 mb-6" />
                <p className="text-xl font-serif text-white mb-2">Vault Empty</p>
                <p className="text-slate-400">Save a timetable to access your historical logs here.</p>
              </div>
            ) : (
              <div className="grid gap-4">
                {savedTimetables.map((item) => (
                  <div 
                    key={item.id} 
                    className="glass-panel border-white/5 bg-slate-900/40 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 group hover:bg-white/10 transition-colors cursor-pointer"
                    onClick={() => {
                      setTimetable(item.timetable);
                      setActiveTab('view');
                      window.scrollTo({ top: 0, behavior: 'smooth' });
                    }}
                  >
                    <div className="flex items-center gap-5">
                      <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-500/20 to-cyan-500/20 border border-indigo-500/30 flex items-center justify-center font-bold text-indigo-300 text-lg group-hover:scale-110 transition-transform">
                        #{item.id}
                      </div>
                      <div>
                        <h4 className="text-lg font-serif text-white group-hover:text-indigo-200 transition-colors">Operational Matrix Archive</h4>
                        <p className="text-sm text-slate-400 mt-1 flex items-center gap-2">
                          <History className="w-3.5 h-3.5" />
                          {new Date(item.created_at).toLocaleString(undefined, {
                             dateStyle: 'medium',
                             timeStyle: 'short'
                          })}
                        </p>
                      </div>
                    </div>
                    <div className="glass-button bg-white/5 border border-white/10 text-sm group-hover:bg-indigo-500 group-hover:border-indigo-500 transition-colors w-full sm:w-auto">
                      Load Matrix <ChevronRight className="w-4 h-4" />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Modern Compact Footer */}
      <footer className="border-t border-white/5 bg-slate-950/80 backdrop-blur-lg mt-auto relative z-10">
        <div className="max-w-7xl mx-auto px-6 py-8 flex flex-col sm:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-2">
            <Calendar className="w-5 h-5 text-indigo-500" />
            <span className="text-sm font-semibold text-white tracking-widest uppercase">TimetableAI Pro</span>
          </div>
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2 bg-white/5 px-3 py-1.5 rounded-full border border-white/10">
              <div className="w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_10px_#34d399] animate-pulse"></div>
              <span className="text-xs font-mono text-emerald-400">Systems Online</span>
            </div>
            <p className="text-xs text-slate-500 font-medium">© 2026 Core Infrastructure</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
