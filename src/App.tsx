import React, { useState, useEffect } from 'react';
import { 
  Calendar, 
  Users, 
  Plus, 
  Save, 
  History, 
  UserX, 
  CheckCircle2, 
  AlertCircle,
  Loader2,
  ChevronRight,
  ChevronLeft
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
  const [activeTab, setActiveTab] = useState<'generate' | 'view' | 'history' | 'absent'>('generate');
  const [savedTimetables, setSavedTimetables] = useState<SavedTimetable[]>([]);
  const [absentTeacher, setAbsentTeacher] = useState('');
  const [affectedSlots, setAffectedSlots] = useState<AffectedSlot[]>([]);
  const [currentDayIndex, setCurrentDayIndex] = useState(0);
  const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

  useEffect(() => {
    fetchHistory();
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
    if (!axios.defaults.baseURL && !window.location.host.includes('localhost') && !process.env.SUPABASE_URL) {
      alert("Supabase credentials are not configured. Please set SUPABASE_URL and SUPABASE_ANON_KEY in the Secrets panel.");
      return;
    }
    setLoading(true);
    try {
      await axios.post('/api/save', { timetable });
      await fetchHistory();
      alert("Timetable saved successfully!");
    } catch (error) {
      console.error("Error saving timetable:", error);
      alert("Failed to save. Make sure your Supabase table 'timetables' exists and credentials are correct.");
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

  return (
    <div className="min-h-screen bg-[#F5F5F0] text-[#141414] font-sans">
      {/* Header */}
      <header className="border-b border-[#141414] p-6 flex justify-between items-center bg-white">
        <div className="flex items-center gap-3">
          <Calendar className="w-8 h-8" />
          <h1 className="text-2xl font-bold tracking-tight uppercase">Timetable Master</h1>
        </div>
        <nav className="flex gap-8">
          {[
            { id: 'generate', label: 'Generator', icon: Plus },
            { id: 'view', label: 'View', icon: Calendar },
            { id: 'absent', label: 'Absentee', icon: UserX },
            { id: 'history', label: 'History', icon: History },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={cn(
                "flex items-center gap-2 text-sm font-medium uppercase tracking-widest transition-all",
                activeTab === tab.id ? "opacity-100 border-b-2 border-[#141414]" : "opacity-40 hover:opacity-70"
              )}
            >
              <tab.icon className="w-4 h-4" />
              {tab.label}
            </button>
          ))}
        </nav>
      </header>

      <main className="max-w-7xl mx-auto p-8">
        {/* Generator Tab */}
        {activeTab === 'generate' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-12 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <div className="space-y-8">
              <section>
                <h2 className="text-4xl font-serif italic mb-6">Configure Your Schedule</h2>
                <p className="text-lg opacity-70 mb-8">
                  Input your faculty list and daily structure. Our algorithm ensures no teacher is double-booked and maintains a balanced distribution.
                </p>
              </section>

              <div className="space-y-6 bg-white p-8 border border-[#141414] shadow-[8px_8px_0px_0px_rgba(20,20,20,1)]">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-widest mb-2 opacity-50">Faculty Members (Comma Separated)</label>
                  <textarea
                    value={teachers}
                    onChange={(e) => setTeachers(e.target.value)}
                    className="w-full p-4 border border-[#141414] focus:outline-none focus:ring-2 focus:ring-[#141414] min-h-[120px] font-mono text-sm"
                    placeholder="Enter teacher names..."
                  />
                </div>

                <div className="grid grid-cols-1 gap-6">
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-widest mb-2 opacity-50">Periods Per Day</label>
                    <input
                      type="number"
                      value={periodsPerDay}
                      onChange={(e) => setPeriodsPerDay(parseInt(e.target.value))}
                      className="w-full p-4 border border-[#141414] focus:outline-none focus:ring-2 focus:ring-[#141414]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold uppercase tracking-widest mb-2 opacity-50">Target Classes (Comma Separated)</label>
                    <textarea
                      value={classes}
                      onChange={(e) => setClasses(e.target.value)}
                      className="w-full p-4 border border-[#141414] focus:outline-none focus:ring-2 focus:ring-[#141414] min-h-[120px] font-mono text-sm"
                      placeholder="Enter class names..."
                    />
                  </div>
                </div>

                <button
                  onClick={generateTimetable}
                  disabled={loading}
                  className="w-full bg-[#141414] text-white p-4 font-bold uppercase tracking-widest hover:bg-[#333] transition-colors flex justify-center items-center gap-2"
                >
                  {loading ? <Loader2 className="animate-spin" /> : <Plus className="w-5 h-5" />}
                  Generate Timetable
                </button>
              </div>
            </div>

            <div className="hidden md:block">
              <div className="aspect-square bg-[#E4E3E0] border border-[#141414] relative overflow-hidden">
                <div className="absolute inset-0 opacity-10" style={{ backgroundImage: 'radial-gradient(#141414 1px, transparent 1px)', backgroundSize: '20px 20px' }}></div>
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-center">
                  <Calendar className="w-32 h-32 mx-auto mb-4 opacity-20" />
                  <span className="text-xs font-mono uppercase tracking-[0.5em] opacity-30">System Ready</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* View Tab */}
        {activeTab === 'view' && (
          <div className="animate-in fade-in duration-500">
            {!timetable ? (
              <div className="text-center py-20 border-2 border-dashed border-[#141414] opacity-40">
                <AlertCircle className="w-12 h-12 mx-auto mb-4" />
                <p className="text-xl font-serif italic">No timetable generated yet.</p>
              </div>
            ) : (
              <div className="space-y-8">
                <div className="flex justify-between items-end">
                  <div>
                    <h2 className="text-5xl font-serif italic">{days[currentDayIndex]}</h2>
                    <p className="text-sm font-mono uppercase tracking-widest opacity-50 mt-2">Weekly Schedule View</p>
                  </div>
                  <div className="flex gap-4">
                    <button 
                      onClick={() => setCurrentDayIndex(prev => Math.max(0, prev - 1))}
                      className="p-3 border border-[#141414] hover:bg-white transition-colors"
                    >
                      <ChevronLeft />
                    </button>
                    <button 
                      onClick={() => setCurrentDayIndex(prev => Math.min(days.length - 1, prev + 1))}
                      className="p-3 border border-[#141414] hover:bg-white transition-colors"
                    >
                      <ChevronRight />
                    </button>
                    <button
                      onClick={saveTimetable}
                      disabled={loading}
                      className="bg-[#141414] text-white px-6 py-3 font-bold uppercase tracking-widest flex items-center gap-2 hover:bg-[#333]"
                    >
                      {loading ? <Loader2 className="animate-spin w-4 h-4" /> : <Save className="w-4 h-4" />}
                      Save to Cloud
                    </button>
                  </div>
                </div>

                <div className="overflow-x-auto border border-[#141414] bg-white shadow-[12px_12px_0px_0px_rgba(20,20,20,1)]">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-[#141414] text-white">
                        <th className="p-6 border-r border-white/20 text-xs font-bold uppercase tracking-widest">Class / Period</th>
                        {Array.from({ length: periodsPerDay }).map((_, i) => (
                          <th key={i} className="p-6 text-xs font-bold uppercase tracking-widest text-center">
                            P{i + 1}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {classes.split(',').map(c => c.trim()).filter(Boolean).map((className) => (
                        <tr key={className} className="border-b border-[#141414] hover:bg-gray-50 transition-colors">
                          <td className="p-6 border-r border-[#141414] font-bold bg-gray-50">
                            {className}
                          </td>
                          {Array.from({ length: periodsPerDay }).map((_, i) => (
                            <td key={i} className="p-6 text-center group relative">
                              <span className="text-sm font-medium">
                                {timetable[days[currentDayIndex]]?.[i + 1]?.[className] || "-"}
                              </span>
                              <div className="absolute inset-0 bg-[#141414] text-white opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-[10px] font-mono uppercase">
                                Slot Assigned
                              </div>
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="flex gap-4 mt-12">
                  <div className="flex-1 p-8 border border-[#141414] bg-white">
                    <h3 className="text-xs font-bold uppercase tracking-widest mb-4 opacity-50">Absentee Check</h3>
                    <div className="flex gap-4">
                      <select 
                        value={absentTeacher}
                        onChange={(e) => setAbsentTeacher(e.target.value)}
                        className="flex-1 p-3 border border-[#141414] focus:outline-none"
                      >
                        <option value="">Select Teacher...</option>
                        {teachers.split(",").map(t => t.trim()).filter(Boolean).map(t => (
                          <option key={t} value={t}>{t}</option>
                        ))}
                      </select>
                      <button 
                        onClick={checkAbsentTeacher}
                        className="bg-[#141414] text-white px-6 py-3 font-bold uppercase tracking-widest hover:bg-[#333]"
                      >
                        Check Impact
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
          <div className="animate-in fade-in duration-500">
            <h2 className="text-4xl font-serif italic mb-8">Impact Analysis: {absentTeacher}</h2>
            
            {affectedSlots.length === 0 ? (
              <div className="p-12 border-2 border-dashed border-[#141414] text-center opacity-40">
                <CheckCircle2 className="w-12 h-12 mx-auto mb-4" />
                <p className="text-xl font-serif italic">No affected slots found or no teacher selected.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {affectedSlots.map((slot, idx) => (
                  <div key={idx} className="bg-white border border-[#141414] p-6 shadow-[6px_6px_0px_0px_rgba(20,20,20,1)]">
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <span className="text-[10px] font-mono uppercase tracking-widest bg-[#141414] text-white px-2 py-1">
                          {slot.day}
                        </span>
                        <h4 className="text-xl font-bold mt-2">{slot.className}</h4>
                      </div>
                      <span className="text-sm font-mono opacity-50">Period {slot.period}</span>
                    </div>
                    
                    <div className="mt-6">
                      <p className="text-xs font-bold uppercase tracking-widest mb-3 opacity-50">Available Substitutes</p>
                      <div className="flex flex-wrap gap-2">
                        {slot.freeTeachers.length > 0 ? (
                          slot.freeTeachers.map(t => (
                            <span key={t} className="text-xs border border-[#141414] px-2 py-1 hover:bg-[#141414] hover:text-white transition-colors cursor-default">
                              {t}
                            </span>
                          ))
                        ) : (
                          <span className="text-xs italic opacity-40">No free teachers available</span>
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
          <div className="animate-in fade-in duration-500">
            <h2 className="text-4xl font-serif italic mb-8">Saved Schedules</h2>
            
            {savedTimetables.length === 0 ? (
              <div className="p-12 border-2 border-dashed border-[#141414] text-center opacity-40">
                <History className="w-12 h-12 mx-auto mb-4" />
                <p className="text-xl font-serif italic">No saved history found.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {savedTimetables.map((item) => (
                  <div 
                    key={item.id} 
                    className="bg-white border border-[#141414] p-6 flex justify-between items-center hover:bg-gray-50 transition-colors cursor-pointer group"
                    onClick={() => {
                      setTimetable(item.timetable);
                      setActiveTab('view');
                    }}
                  >
                    <div className="flex items-center gap-6">
                      <div className="w-12 h-12 bg-[#141414] text-white flex items-center justify-center font-bold">
                        {item.id}
                      </div>
                      <div>
                        <h4 className="text-lg font-bold">Timetable Archive #{item.id}</h4>
                        <p className="text-xs font-mono opacity-50 uppercase tracking-widest">
                          Generated on {new Date(item.created_at).toLocaleString()}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest opacity-0 group-hover:opacity-100 transition-opacity">
                      Restore View <ChevronRight className="w-4 h-4" />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="mt-20 border-t border-[#141414] p-12 bg-white">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-start md:items-center gap-8">
          <div>
            <h3 className="text-xl font-bold uppercase tracking-tighter">Timetable Master</h3>
            <p className="text-sm opacity-50 mt-2">© 2026 Institutional Resource Planning System</p>
          </div>
          <div className="flex gap-12">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest opacity-30 mb-2">System Status</p>
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
                <span className="text-xs font-mono">Operational</span>
              </div>
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-widest opacity-30 mb-2">Algorithm</p>
              <span className="text-xs font-mono">Greedy Conflict Resolver v2.4</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
