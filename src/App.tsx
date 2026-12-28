/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, ReactNode } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Shield, Leaf, History, Info, Menu, Zap, Droplets, Sparkles, LayoutDashboard, LogOut, RefreshCw } from 'lucide-react';
import IngredientScanner from './components/IngredientScanner';
import AnalysisDisplay from './components/AnalysisDisplay';
import HistoryDashboard from './components/HistoryDashboard';
import { analyzeFoodLabel } from './services/geminiService';
import { FoodAnalysis, HealthMode, ScanHistoryItem, UserStats, Badge } from './types';
import confetti from 'canvas-confetti';
import { HeartPulse, Ban, User, ShieldCheck, Trophy, Star } from 'lucide-react';
import { useEffect } from 'react';
import { auth, db, signInWithGoogle } from './lib/firebase';
import { onAuthStateChanged, signOut, User as FirebaseUser } from 'firebase/auth';
import { 
  collection, 
  query, 
  where, 
  orderBy, 
  onSnapshot, 
  doc, 
  setDoc, 
  updateDoc, 
  getDoc,
  runTransaction,
  serverTimestamp 
} from 'firebase/firestore';

export default function App() {
  const [currentUser, setCurrentUser] = useState<FirebaseUser | null>(null);
  const [isAuthLoading, setIsAuthLoading] = useState(true);
  const [analysis, setAnalysis] = useState<FoodAnalysis | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [healthMode, setHealthMode] = useState<HealthMode>('General');
  const [history, setHistory] = useState<ScanHistoryItem[]>([]);
  const [userStats, setUserStats] = useState<UserStats | null>(null);
  const [view, setView] = useState<'scanner' | 'history'>('scanner');
  const [lastScan, setLastScan] = useState<{ base64: string; mimeType: string } | null>(null);

  // Handle Auth State
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      setIsAuthLoading(false);
    });
    return unsubscribe;
  }, []);

  // Listen to history and stats from Firestore
  useEffect(() => {
    if (!currentUser) {
      setHistory([]);
      setUserStats(null);
      return;
    }

    // 1. History listener
    const historyQuery = query(
      collection(db, 'scans'),
      where('userId', '==', currentUser.uid),
      orderBy('timestamp', 'desc')
    );

    const unsubscribeHistory = onSnapshot(historyQuery, (snapshot) => {
      const items = snapshot.docs.map(doc => ({
        ...doc.data(),
        id: doc.id
      })) as ScanHistoryItem[];
      setHistory(items);
    }, (err) => {
      console.error("Firestore history error:", err);
      setError("Could not load scan history. Please check Firestore permissions and try again.");
    });

    // 2. Stats listener
    const statsDoc = doc(db, 'stats', currentUser.uid);
    const unsubscribeStats = onSnapshot(statsDoc, async (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.data();
        setUserStats(prev => ({
          ...data,
          badges: prev?.badges ?? []
        } as UserStats));
      } else {
        try {
          // Initialize stats if new user
          await setDoc(statsDoc, {
            xp: 0,
            level: 1,
            streak: 0,
            lastScanDate: null,
            totalScans: 0,
            userId: currentUser.uid
          });
        } catch (err) {
          console.error("Firestore stats init error:", err);
        }
      }
    }, (err) => {
      console.error("Firestore stats error:", err);
    });

    // 3. Badges listener
    const badgesQuery = query(
      collection(db, 'badges'),
      where('userId', '==', currentUser.uid),
      orderBy('unlockedAt', 'desc')
    );
    const unsubscribeBadges = onSnapshot(badgesQuery, (snapshot) => {
      const badgeList = snapshot.docs.map(d => d.data()) as Badge[];
      setUserStats(prev => prev ? { ...prev, badges: badgeList } : null);
    }, (err) => {
      console.error("Firestore badges error:", err);
    });

    return () => {
      unsubscribeHistory();
      unsubscribeStats();
      unsubscribeBadges();
    };
  }, [currentUser]);

  const handleScan = async (base64: string, mimeType: string) => {
    if (!currentUser) return;
    
    setIsLoading(true);
    setError(null);
    setLastScan({ base64, mimeType });
    try {
      const result = await analyzeFoodLabel(base64, mimeType, healthMode);
      const safeScore = Math.min(100, Math.max(0, Math.round(Number(result.healthScore) || 0)));
      const safeProductName = (result.productName || 'Scanned Food').slice(0, 200);
      setAnalysis({ ...result, healthScore: safeScore });
      setLastScan(null);
      
      const scanId = crypto.randomUUID();
      const timestamp = Date.now();
      
      // Update data via Firestore Transaction to ensure atomicity
      await runTransaction(db, async (transaction) => {
        const statsRef = doc(db, 'stats', currentUser.uid);
        const statsSnap = await transaction.get(statsRef);

        const candidateBadges: Array<{ id: string; name: string; desc: string; icon: string }> = [];
        const baseStats = statsSnap.exists()
          ? (statsSnap.data() as UserStats)
          : { xp: 0, level: 1, streak: 0, lastScanDate: null, totalScans: 0, badges: [] };

        const now = new Date(timestamp);
        const todayStr = now.toISOString().split('T')[0];

        // XP Logic
        let xpGained = 100;
        if (safeScore >= 80) xpGained += 50;

        const newXp = baseStats.xp + xpGained;
        const newLevel = Math.floor(newXp / 1000) + 1;
        const newTotalScans = baseStats.totalScans + 1;

        // Streak Logic
        let newStreak = baseStats.streak;
        if (baseStats.lastScanDate) {
          const lastDate = new Date(baseStats.lastScanDate);
          const diffDays = Math.floor((now.getTime() - lastDate.getTime()) / (1000 * 60 * 60 * 24));
          if (diffDays === 1) newStreak += 1;
          else if (diffDays > 1) newStreak = 1;
        } else {
          newStreak = 1;
        }

        if (newTotalScans === 1) candidateBadges.push({ id: 'first_scan', name: 'Alamat ng Pagdiskubri', desc: 'Unang scan sa Food Guard.', icon: 'Sparkles' });
        if (newStreak === 3) candidateBadges.push({ id: 'streak_3', name: 'Tibay ng Loob', desc: 'Ginamit ang app nang 3 araw na sunud-sunod.', icon: 'Zap' });
        if (safeScore >= 95) candidateBadges.push({ id: 'high_score', name: 'Huwaran ng Kalusugan', desc: 'Naka-score ng higit sa 95.', icon: 'ShieldCheck' });
        if (healthMode === 'Hypertension' && safeScore >= 85) candidateBadges.push({ id: 'sodium_slayer', name: 'Sodium Slayer', desc: 'Mahusay na pag-iwas sa alat.', icon: 'Droplets' });

        // Firestore transactions require all reads before writes
        const existingBadgeChecks = await Promise.all(
          candidateBadges.map(async (badge) => {
            const badgeRef = doc(db, 'badges', `${currentUser.uid}_${badge.id}`);
            const badgeSnap = await transaction.get(badgeRef);
            return { badge, badgeRef, exists: badgeSnap.exists() };
          })
        );

        // Save Scan
        const scanRef = doc(db, 'scans', scanId);
        transaction.set(scanRef, {
          id: scanId,
          productName: safeProductName,
          healthScore: safeScore,
          timestamp: timestamp,
          healthMode: healthMode,
          userId: currentUser.uid
        });

        // Create or Update Stats
        const nextStats = {
          xp: newXp,
          level: newLevel,
          streak: newStreak,
          totalScans: newTotalScans,
          lastScanDate: todayStr,
          userId: currentUser.uid
        };
        if (statsSnap.exists()) {
          transaction.update(statsRef, nextStats);
        } else {
          transaction.set(statsRef, nextStats);
        }

        // Only create badges that haven't been unlocked yet (badges are immutable)
        for (const { badge, badgeRef, exists } of existingBadgeChecks) {
          if (!exists) {
            transaction.set(badgeRef, {
              id: badge.id,
              name: badge.name,
              description: badge.desc,
              icon: badge.icon,
              unlockedAt: timestamp,
              userId: currentUser.uid
            });
          }
        }

        // Level up confetti
        if (newLevel > baseStats.level) {
          confetti({
            particleCount: 200,
            spread: 100,
            origin: { y: 0.3 }
          });
        }
      });
      
      // Ping server for Audit Log visibility
      fetch('/api/audit-log', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: currentUser.uid,
          type: 'SCAN_INSERTED',
          details: { productName: safeProductName, score: safeScore }
        })
      }).catch((logErr) => {
        console.error("Audit log failed", logErr);
      });

      if (safeScore >= 80) {
        confetti({
          particleCount: 150,
          spread: 70,
          origin: { y: 0.6 },
          colors: ['#FFD700', '#0038A8', '#CE1126', '#22c55e']
        });
      }
    } catch (err: any) {
      console.error("Scan error:", err);
      const message = err?.message || "Ay naku! Kinapos ang analysis. Please try a clearer photo.";
      setError(message);
    } finally {
      setIsLoading(false);
    }
  };

  const reset = () => {
    setAnalysis(null);
    setError(null);
    setLastScan(null);
  };

  if (isAuthLoading) {
    return (
      <div className="min-h-screen bg-wellness-cream flex items-center justify-center">
        <motion.div 
          animate={{ rotate: 360 }}
          transition={{ repeat: Infinity, duration: 1, ease: 'linear' }}
          className="w-12 h-12 border-4 border-healthy border-t-transparent rounded-full"
        />
      </div>
    );
  }

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-wellness-cream font-sans flex flex-col items-center justify-center p-4">
        <div className="w-20 h-20 bg-white border-2 border-healthy rounded-3xl flex items-center justify-center text-healthy shadow-xl mb-8">
          <Shield size={40} strokeWidth={2.5} />
        </div>
        <div className="text-center space-y-4 max-w-sm">
          <h1 className="text-3xl font-display font-black text-neutral-900 tracking-tight">Pinoy Food Guard</h1>
          <p className="text-neutral-500 font-medium">Bantayan natin ang kalusugan ng bawat pamilyang Pilipino.</p>
        </div>
        <button 
          onClick={signInWithGoogle}
          className="mt-12 flex items-center gap-3 px-8 py-4 bg-white border border-neutral-200 rounded-2xl font-bold shadow-lg hover:shadow-xl transition-all group active:scale-95"
        >
          <img src="https://www.google.com/favicon.ico" className="w-5 h-5" alt="Google" />
          <span>Maki-connect gamit ang Google</span>
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-wellness-cream font-sans selection:bg-healthy/20 overflow-x-hidden">
      {/* Background Decoration */}
      <div className="fixed -top-24 -right-24 w-96 h-96 bg-healthy/5 organic-shape -z-10 blur-3xl animate-pulse" />
      <div className="fixed top-1/2 -left-24 w-64 h-64 bg-brand-yellow/5 organic-shape -z-10 blur-2xl" />

      {/* Header */}
      <header className="sticky top-0 z-50 bg-wellness-cream/70 backdrop-blur-lg border-b border-neutral-100">
        <div className="max-w-7xl mx-auto px-4 h-20 flex items-center justify-between">
          <div className="flex items-center gap-3 cursor-pointer group" onClick={reset}>
            <div className="w-12 h-12 bg-wellness-cream border-2 border-healthy rounded-2xl flex items-center justify-center text-healthy shadow-sm group-hover:scale-110 transition-all duration-500 relative">
              <Shield size={28} strokeWidth={2.5} />
              <Leaf size={14} className="absolute text-healthy fill-healthy" style={{ top: '48%', left: '50%', transform: 'translate(-50%, -50%)' }} />
            </div>
            <div>
              <h1 className="font-display font-extrabold text-xl tracking-tighter text-neutral-800 leading-none">
                Pinoy <span className="text-healthy">Food Guard</span>
              </h1>
              <p className="text-[9px] uppercase tracking-[0.2em] font-bold text-neutral-400">Bantay-Kalusugan</p>
            </div>
          </div>
          
          <div className="flex items-center gap-4">
            {userStats && (
              <div className="hidden md:flex items-center gap-3 px-4 py-2 bg-white rounded-full border border-neutral-100 shadow-sm">
                <div className="w-8 h-8 rounded-full bg-healthy/10 flex items-center justify-center text-healthy">
                  <Star size={16} fill="currentColor" />
                </div>
                <div className="flex flex-col -gap-1">
                  <span className="text-[10px] font-black uppercase tracking-widest text-neutral-400">Level {userStats.level}</span>
                  <div className="w-24 h-1 bg-neutral-100 rounded-full mt-0.5 overflow-hidden">
                    <motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: `${(userStats.xp % 1000) / 10}%` }}
                      className="h-full bg-healthy" 
                    />
                  </div>
                </div>
              </div>
            )}
            
            <div className="flex items-center gap-2">
              <button 
                onClick={() => setView(view === 'history' ? 'scanner' : 'history')}
                className={`flex items-center gap-2 px-4 py-2 rounded-full border border-neutral-100 text-xs font-bold transition-all shadow-sm ${view === 'history' ? 'bg-healthy text-white border-healthy' : 'bg-white text-neutral-500 hover:bg-neutral-50'}`}
              >
                {view === 'history' ? <LayoutDashboard size={16} /> : <History size={16} />}
                <span className="hidden sm:inline">{view === 'history' ? 'Scanner' : 'Kasaysayan'}</span>
              </button>
              
              <button 
                onClick={() => signOut(auth)}
                className="p-2.5 rounded-full bg-white border border-neutral-100 text-neutral-400 hover:text-brand-red transition-colors shadow-sm"
                title="Sign Out"
              >
                <LogOut size={16} />
              </button>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 py-12">
        <AnimatePresence mode="wait">
          {view === 'history' ? (
            <HistoryDashboard 
              key="history-dashboard"
              history={history} 
              userStats={userStats}
              onBack={() => setView('scanner')} 
            />
          ) : !analysis ? (
            <motion.div
              key="scanner-view"
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.02 }}
              className="space-y-16 pb-20"
            >
              <div className="text-center space-y-6">
                <h2 className="text-5xl md:text-7xl font-display font-extrabold text-neutral-900 tracking-tight leading-[0.9]">
                  Kain nang <span className="text-healthy font-serif italic font-normal px-2">Ligtas</span>, <br /> 
                  Buhay ay <span className="text-healthy underline decoration-brand-yellow/50 underline-offset-8">Lakas.</span>
                </h2>
                <div className="flex items-center justify-center gap-4">
                  <span className="h-px w-12 bg-neutral-200 hidden sm:block" />
                  <p className="text-neutral-500 leading-relaxed uppercase tracking-[0.3em] text-[10px] font-extrabold">
                    Expert Label Analysis for the Filipino Family
                  </p>
                  <span className="h-px w-12 bg-neutral-200 hidden sm:block" />
                </div>
              </div>

              {/* Health Mode Selector */}
              <div className="max-w-xl mx-auto space-y-6 bg-white/50 backdrop-blur-sm p-8 rounded-[2.5rem] border border-white shadow-sm">
                <div className="flex items-center justify-between px-2">
                  <h3 className="font-display font-bold uppercase tracking-widest text-neutral-500 text-[10px] flex items-center gap-2">
                    <User size={14} className="text-healthy" />
                    Pumili ng Guard Mode
                  </h3>
                  <div className="flex gap-1.5">
                    <div className="w-1.5 h-1.5 rounded-full bg-brand-blue/30" />
                    <div className="w-1.5 h-1.5 rounded-full bg-brand-red/30" />
                    <div className="w-1.5 h-1.5 rounded-full bg-brand-yellow/30" />
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <ModeButton 
                    active={healthMode === 'General'} 
                    onClick={() => setHealthMode('General')} 
                    label="Pangkalahatan" 
                    icon={<User size={20} />}
                    color="text-healthy"
                  />
                  <ModeButton 
                    active={healthMode === 'Hypertension'} 
                    onClick={() => setHealthMode('Hypertension')} 
                    label="Puso (BP)" 
                    icon={<HeartPulse size={20} />}
                    color="text-brand-red"
                  />
                  <ModeButton 
                    active={healthMode === 'Diabetic'} 
                    onClick={() => setHealthMode('Diabetic')} 
                    label="Asukal" 
                    icon={<Ban size={20} />}
                    color="text-brand-yellow"
                  />
                </div>
                <div className="bg-sage/40 p-4 rounded-2xl">
                  <p className="text-xs text-center text-forest/70 font-medium leading-relaxed italic">
                    {healthMode === 'General' && "“Standard analysis focused on general well-being and nutrients.”"}
                    {healthMode === 'Hypertension' && "“Tututok tayo sa Sodium. Mahigpit tayo sa mga maaalat na sangkap gaya ng Patis at Toyo.”"}
                    {healthMode === 'Diabetic' && "“Sisiyasatin natin ang mga 'Added Sugars' at glycemic markers para sa 'yong asukal.”"}
                  </p>
                </div>
              </div>

              <IngredientScanner onScan={handleScan} isLoading={isLoading} />

              {error && (
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="max-w-md mx-auto p-5 bg-caution/10 border border-caution/20 rounded-[2rem] text-caution text-center text-sm font-medium space-y-4"
                >
                  <p>{error}</p>
                  {lastScan && (
                    <button
                      type="button"
                      onClick={() => handleScan(lastScan.base64, lastScan.mimeType)}
                      disabled={isLoading}
                      className="inline-flex items-center gap-2 px-5 py-2.5 bg-caution text-white rounded-full text-xs font-bold uppercase tracking-widest hover:bg-caution/90 transition-colors disabled:opacity-50"
                    >
                      <RefreshCw size={14} className={isLoading ? 'animate-spin' : ''} />
                      <span>{isLoading ? 'Retrying...' : 'Retry'}</span>
                    </button>
                  )}
                </motion.div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto pt-12">
                <FeatureCard 
                  title="Sodium Alert" 
                  desc="Identify hidden salts that affect your blood pressure." 
                  icon={<Zap size={20} />}
                  color="bg-brand-yellow"
                />
                <FeatureCard 
                  title="Sugar Watch" 
                  desc="Spot artificial sweeteners and hidden syrups in local snacks." 
                  icon={<Droplets size={20} />}
                  color="bg-brand-red"
                />
                <FeatureCard 
                  title="Nutri-Bayan" 
                  desc="Healthier substitutions for traditional Pinoy home cooking." 
                  icon={<Sparkles size={20} />}
                  color="bg-healthy"
                />
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="analysis-view"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-8"
            >
              <div className="flex items-center justify-between">
                <button 
                  onClick={reset}
                  className="px-6 py-2 bg-neutral-200 text-neutral-700 rounded-full font-bold text-xs uppercase tracking-widest hover:bg-neutral-300 transition-colors"
                >
                  Scan Another
                </button>
                <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-healthy/60">
                  <div className="relative flex items-center justify-center">
                    <Shield size={12} strokeWidth={3} />
                    <Leaf size={6} className="absolute fill-healthy" style={{ top: '48%', left: '50%', transform: 'translate(-50%, -50%)' }} />
                  </div>
                  <span>Verified Analysis</span>
                </div>
              </div>
              
              <AnalysisDisplay analysis={analysis} healthMode={healthMode} />
            </motion.div>
          )}
        </AnimatePresence>
      </main>

      {/* Footer Branding */}
      <footer className="py-12 border-t border-neutral-100 mt-20">
        <div className="max-w-7xl mx-auto px-4 flex flex-col items-center gap-4">
          <div className="flex gap-1">
            <div className="w-1.5 h-1.5 rounded-full bg-brand-blue" />
            <div className="w-1.5 h-1.5 rounded-full bg-brand-red" />
            <div className="w-1.5 h-1.5 rounded-full bg-brand-yellow" />
          </div>
          <p className="text-[10px] text-neutral-400 font-bold uppercase tracking-[0.3em]">
            Bantay-Kalusugan ng Bawat Pilipino
          </p>
        </div>
      </footer>
    </div>
  );
}

function FeatureCard({ title, desc, color, icon }: { title: string, desc: string, color: string, icon: ReactNode }) {
  return (
    <div className="bg-white/60 backdrop-blur-sm p-8 rounded-[2.5rem] border border-white shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 group">
      <div className={`w-12 h-12 ${color} bg-opacity-10 rounded-2xl flex items-center justify-center ${color.replace('bg-', 'text-')} mb-6 group-hover:scale-110 transition-transform`}>
        {icon}
      </div>
      <h3 className="font-display font-bold text-xl text-neutral-800 mb-3 tracking-tight">{title}</h3>
      <p className="text-neutral-500 text-sm leading-relaxed font-medium">{desc}</p>
    </div>
  );
}

interface ModeButtonProps {
  active: boolean;
  onClick: () => void;
  label: string;
  icon: ReactNode;
  color?: string;
}

function ModeButton({ active, onClick, label, icon, color = "text-healthy" }: ModeButtonProps) {
  return (
    <button
      onClick={onClick}
      className={`
        flex flex-col items-center justify-center gap-3 p-5 rounded-[2rem] border transition-all duration-300
        ${active 
          ? 'bg-white border-neutral-100 shadow-md scale-105' 
          : 'bg-neutral-50 border-transparent text-neutral-400 hover:bg-white hover:border-neutral-100'}
      `}
    >
      <div className={`${active ? color : 'text-neutral-300'} transition-colors`}>
        {icon}
      </div>
      <span className={`text-[9px] font-extrabold uppercase tracking-[0.2em] ${active ? 'text-neutral-800' : 'text-neutral-400'}`}>
        {label}
      </span>
      {active && (
        <motion.div 
          layoutId="activeDot"
          className={`w-1 h-1 rounded-full ${color.replace('text-', 'bg-')}`} 
        />
      )}
    </button>
  );
}
