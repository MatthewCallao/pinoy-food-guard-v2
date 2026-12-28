/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { motion } from "motion/react";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { ScanHistoryItem, UserStats } from "../types";
import { TrendingUp, Calendar, ArrowLeft, Star, Flame, Trophy, Sparkles, Zap, Droplets, ShieldCheck } from "lucide-react";

interface HistoryDashboardProps {
  history: ScanHistoryItem[];
  userStats: UserStats | null;
  onBack: () => void;
}

export default function HistoryDashboard({ history, userStats, onBack }: HistoryDashboardProps) {
  // Process data for the chart (group by day of the week)
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const now = new Date();
  
  // Last 7 days chart data
  const chartData = Array.from({ length: 7 }).map((_, i) => {
    const d = new Date();
    d.setDate(now.getDate() - (6 - i));
    const dayName = days[d.getDay()];
    const dateStr = d.toLocaleDateString();
    
    const dayScans = history.filter(item => 
      new Date(item.timestamp).toLocaleDateString() === dateStr
    );
    
    const avgScore = dayScans.length > 0 
      ? Math.round(dayScans.reduce((acc, curr) => acc + curr.healthScore, 0) / dayScans.length)
      : 0;
      
    return { name: dayName, score: avgScore, count: dayScans.length };
  });

  const averageWeekly = history.length > 0
    ? Math.round(history.reduce((acc, curr) => acc + curr.healthScore, 0) / history.length)
    : 0;

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      className="max-w-4xl mx-auto space-y-8 pb-20"
    >
      <div className="flex items-center justify-between">
        <button 
          onClick={onBack}
          className="flex items-center gap-2 text-neutral-500 hover:text-neutral-800 font-bold uppercase tracking-widest text-[10px] transition-colors"
        >
          <ArrowLeft size={16} />
          Bumalik sa Scanner
        </button>
        <div className="flex items-center gap-2 px-4 py-1.5 bg-healthy/10 rounded-full text-[10px] font-extrabold uppercase tracking-widest text-healthy border border-healthy/20 shadow-sm">
           <TrendingUp size={12} />
           Live Stats
        </div>
      </div>

      <div className="text-center space-y-2">
        <h2 className="text-4xl font-display font-black text-neutral-900 tracking-tight">
          Bantay-<span className="text-healthy font-serif italic font-normal">Kasaysayan</span>
        </h2>
        <p className="text-neutral-400 text-[10px] font-extrabold uppercase tracking-[0.2em]">
          Weekly Nutritional Progress Dashboard
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {userStats && (
          <div className="md:col-span-3 grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="bg-white rounded-[2.5rem] p-8 border border-neutral-100 shadow-sm flex items-center justify-between group overflow-hidden relative">
              <Star size={80} className="absolute -right-4 -bottom-4 text-healthy/5 group-hover:scale-110 transition-transform" />
              <div className="space-y-1">
                <p className="text-[10px] font-extrabold uppercase tracking-widest text-neutral-400">Current Level</p>
                <div className="text-4xl font-display font-black text-neutral-800">Lv. {userStats.level}</div>
              </div>
              <div className="text-right space-y-2">
                <p className="text-[10px] font-extrabold uppercase tracking-widest text-healthy">{userStats.xp % 1000} / 1000 XP</p>
                <div className="w-32 h-2 bg-neutral-100 rounded-full overflow-hidden">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: `${(userStats.xp % 1000) / 10}%` }}
                    className="h-full bg-healthy" 
                  />
                </div>
              </div>
            </div>

            <div className="bg-white rounded-[2.5rem] p-8 border border-neutral-100 shadow-sm flex items-center justify-between group overflow-hidden relative">
              <Flame size={80} className="absolute -right-4 -bottom-4 text-brand-red/5 group-hover:scale-110 transition-transform" />
              <div className="space-y-1">
                <p className="text-[10px] font-extrabold uppercase tracking-widest text-neutral-400">Current Streak</p>
                <div className="text-4xl font-display font-black text-brand-red">{userStats.streak} Days</div>
              </div>
              <div className="text-brand-red bg-brand-red/10 p-3 rounded-2xl">
                <Flame size={24} fill="currentColor" />
              </div>
            </div>

            <div className="bg-white rounded-[2.5rem] p-8 border border-neutral-100 shadow-sm flex items-center justify-between group overflow-hidden relative">
              <Trophy size={80} className="absolute -right-4 -bottom-4 text-brand-yellow/5 group-hover:scale-110 transition-transform" />
              <div className="space-y-1">
                <p className="text-[10px] font-extrabold uppercase tracking-widest text-neutral-400">Total Scans</p>
                <div className="text-4xl font-display font-black text-brand-yellow">{userStats.totalScans}</div>
              </div>
              <div className="text-brand-yellow bg-brand-yellow/10 p-3 rounded-2xl">
                <Trophy size={24} fill="currentColor" />
              </div>
            </div>

            <div className="bg-white rounded-[2.5rem] p-8 border border-neutral-100 shadow-sm flex items-center justify-between group overflow-hidden relative">
              <ShieldCheck size={80} className="absolute -right-4 -bottom-4 text-brand-blue/5 group-hover:scale-110 transition-transform" />
              <div className="space-y-1">
                <p className="text-[10px] font-extrabold uppercase tracking-widest text-neutral-400">Badges</p>
                <div className="text-4xl font-display font-black text-brand-blue">{userStats.badges.length} / 4</div>
              </div>
              <div className="text-brand-blue bg-brand-blue/10 p-3 rounded-2xl">
                <ShieldCheck size={24} fill="currentColor" />
              </div>
            </div>
          </div>
        )}

        <div className="md:col-span-2 bg-white rounded-[2.5rem] p-8 border border-neutral-100 shadow-sm flex flex-col">
          <div className="flex items-center justify-between mb-8">
            <h3 className="font-display font-bold text-neutral-800">Weekly Health Trend</h3>
            <div className="flex items-center gap-2 text-[10px] text-neutral-400 font-bold uppercase">
              <Calendar size={12} />
              Past 7 Days
            </div>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="colorScore" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#16a34a" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#16a34a" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                <XAxis 
                  dataKey="name" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fontSize: 10, fontWeight: 700, fill: '#A3A3A3' }}
                  dy={10}
                />
                <YAxis 
                  hide 
                  domain={[0, 100]}
                />
                <Tooltip 
                  contentStyle={{ borderRadius: '1rem', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                  labelStyle={{ fontWeight: 800, color: '#171717' }}
                />
                <Area 
                  type="monotone" 
                  dataKey="score" 
                  stroke="#16a34a" 
                  strokeWidth={3}
                  fillOpacity={1} 
                  fill="url(#colorScore)" 
                  animationDuration={1500}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-healthy text-white rounded-[2.5rem] p-8 shadow-lg shadow-healthy/20 relative overflow-hidden group">
            <TrendingUp size={120} className="absolute -bottom-4 -right-4 opacity-10 group-hover:scale-110 transition-transform duration-700" />
            <p className="text-[10px] font-extrabold uppercase tracking-widest opacity-80 mb-1">Weekly Average</p>
            <div className="text-5xl font-display font-black tracking-tighter mb-4">{averageWeekly}</div>
            <p className="text-xs font-medium leading-relaxed opacity-90">
              {averageWeekly >= 80 ? "Excellent! Your cart is exceptionally healthy this week." : 
               averageWeekly >= 50 ? "Good job! You're making conscious choices." : 
               averageWeekly > 0 ? "Potential for improvement. Try more natural alternatives." :
               "Start scanning to build your history!"}
            </p>
          </div>

          <div className="bg-white rounded-[2.5rem] p-8 border border-neutral-100 shadow-sm">
            <h3 className="font-display font-bold text-neutral-800 text-sm mb-4 tracking-tight">Recent Scans</h3>
            <div className="space-y-4">
              {history.slice(-4).reverse().map((item) => (
                <div key={item.id} className="flex items-center justify-between group">
                  <div className="truncate max-w-[120px]">
                    <p className="text-xs font-bold text-neutral-800 truncate">{item.productName}</p>
                    <p className="text-[9px] text-neutral-400 font-medium">
                      {new Date(item.timestamp).toLocaleDateString()}
                    </p>
                  </div>
                  <div className={`text-sm font-black ${item.healthScore >= 80 ? 'text-healthy' : item.healthScore >= 50 ? 'text-moderate' : 'text-caution'}`}>
                    {item.healthScore}
                  </div>
                </div>
              ))}
              {history.length === 0 && (
                <p className="text-xs text-neutral-400 italic text-center py-4">Walang kasaysayan.</p>
              )}
            </div>
          </div>
        </div>

        {userStats && userStats.badges.length > 0 && (
          <div className="md:col-span-3 space-y-6">
            <div className="flex items-center justify-between px-2">
              <h3 className="font-display font-bold text-neutral-800 tracking-tight">Koleksyon ng <span className="text-healthy italic">Anting-Anting</span></h3>
              <p className="text-[10px] text-neutral-400 font-extrabold uppercase tracking-widest">Amulets of Health</p>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
              {userStats.badges.map((badge) => (
                <div key={badge.id} className="bg-white rounded-[2rem] p-6 border border-neutral-100 shadow-sm hover:shadow-md transition-shadow group text-center space-y-4">
                  <div className="w-16 h-16 mx-auto bg-wellness-cream rounded-2xl flex items-center justify-center text-healthy group-hover:rotate-12 transition-transform">
                    {badge.icon === 'Sparkles' && <Sparkles size={32} />}
                    {badge.icon === 'Zap' && <Zap size={32} />}
                    {badge.icon === 'ShieldCheck' && <ShieldCheck size={32} />}
                    {badge.icon === 'Droplets' && <Droplets size={32} />}
                  </div>
                  <div>
                    <h4 className="font-display font-bold text-neutral-800 text-sm leading-tight">{badge.name}</h4>
                    <p className="text-[10px] text-neutral-400 font-medium leading-tight mt-1">{badge.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </motion.div>
  );
}
