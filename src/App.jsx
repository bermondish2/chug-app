import React, { useCallback, useEffect, useRef, useState } from "react";
import { BarChart3, BookOpen, Wind, Settings, Moon, Sun, ArrowLeft, Play, Pause, RotateCcw, Save } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";

const routes = ["/welcome", "/home", "/journal", "/stats", "/breathe", "/settings"];
const normalizeRoute = (path) => (routes.includes(path) ? path : "/welcome");
const getRouteFromHash = () => normalizeRoute((window.location.hash || "#/welcome").slice(1));
const SESS_KEY = "chug.sessions";
const JOURNAL_KEY = "chug.journal";

const GRADIENT = { background: "linear-gradient(180deg, #1e285f 0%, #2b325f 30%, #6b5973 70%, #e5b6a0 100%)" };

const TECHNIQUES = {
  box: { name: "Box 4-4-4-4", phases: ["Inhale", "Hold", "Exhale", "Hold"], durations: [4, 4, 4, 4] },
  fourSevenEight: { name: "4-7-8 Relax", phases: ["Inhale", "Hold", "Exhale"], durations: [4, 7, 8] },
  coherent: { name: "Coherent 5-5", phases: ["Inhale", "Exhale"], durations: [5, 5] },
  equal6: { name: "Equal 6-6", phases: ["Inhale", "Exhale"], durations: [6, 6] },
  energize: { name: "Energize 2-2", phases: ["Inhale", "Exhale"], durations: [2, 2] },
  calm: { name: "Calm 5-7", phases: ["Inhale", "Exhale"], durations: [5, 7] },
  focus: { name: "Focus 4-6", phases: ["Inhale", "Exhale"], durations: [4, 6] },
  stressRelief: { name: "Stress Relief 4-5-6", phases: ["Inhale", "Hold", "Exhale"], durations: [4, 5, 6] },
  sleep: { name: "Sleep 4-8", phases: ["Inhale", "Exhale"], durations: [4, 8] },
  deep: { name: "Deep 7-7", phases: ["Inhale", "Exhale"], durations: [7, 7] },
  rhythm: { name: "Rhythm 5-4", phases: ["Inhale", "Exhale"], durations: [5, 4] },
  harmony: { name: "Harmony 3-3", phases: ["Inhale", "Exhale"], durations: [3, 3] },
};

const PageShell = ({ children }) => (
  <div className="min-h-screen p-8" style={GRADIENT}>
    <main className="max-w-2xl mx-auto pb-24">{children}</main>
  </div>
);

const TopBar = ({ title, navigate, darkMode, setDarkMode }) => (
  <header className="flex items-center justify-between mb-8 text-white">
    <button onClick={() => navigate("/home")}><ArrowLeft size={18} /></button>
    <h1 className="text-lg font-medium">{title}</h1>
    <button onClick={() => setDarkMode(!darkMode)}>{darkMode ? <Sun size={18} /> : <Moon size={18} />}</button>
  </header>
);

function BreatheScreen({ navigate, onComplete }) {
  const shouldReduceMotion = useReducedMotion();
  const [technique, setTechnique] = useState("box");
  const [sessionLength, setSessionLength] = useState(3);
  const [isRunning, setIsRunning] = useState(false);
  const [phaseIndex, setPhaseIndex] = useState(0);
  const [elapsed, setElapsed] = useState(0);

  const audioCtxRef = useRef(null);
  const unlockAudio = () => {
    if (!audioCtxRef.current) {
      try { audioCtxRef.current = new (window.AudioContext || window.webkitAudioContext)(); } catch { audioCtxRef.current = null; }
    }
  };
  const playChime = (freq = 440, dur = 0.12) => {
    const ctx = audioCtxRef.current; if (!ctx) return;
    const t0 = ctx.currentTime + 0.01;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine"; osc.frequency.setValueAtTime(freq, t0);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(0.15, t0 + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain); gain.connect(ctx.destination);
    osc.start(t0); osc.stop(t0 + dur + 0.02);
  };

  const buzz = (pattern = [20]) => { try { navigator.vibrate && navigator.vibrate(pattern); } catch {} };

  const active = TECHNIQUES[technique];
  const currentPhase = active.phases[phaseIndex];
  const currentSeconds = active.durations[phaseIndex];
  const totalSeconds = sessionLength * 60;

  useEffect(() => {
    if (!isRunning) return;
    const phaseMs = (active.durations[phaseIndex] || 4) * 1000;
    const t = setTimeout(() => setPhaseIndex((i) => (i + 1) % active.phases.length), phaseMs);
    const i = setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => { clearTimeout(t); clearInterval(i); };
  }, [isRunning, phaseIndex, active]);

  useEffect(() => {
    if (!isRunning) return;
    const tone = currentPhase === 'Inhale' ? 528 : currentPhase === 'Exhale' ? 396 : 440;
    playChime(tone, 0.12);
    buzz(currentPhase === 'Hold' ? [10,60,10] : [20]);
  }, [phaseIndex]);

  useEffect(() => {
    if (elapsed >= totalSeconds && isRunning) {
      setIsRunning(false);
      onComplete && onComplete({ technique, minutes: sessionLength, at: Date.now() });
      playChime(660, 0.14); setTimeout(() => playChime(880, 0.16), 120);
      buzz([30,70,30]);
    }
  }, [elapsed, totalSeconds, isRunning]);

  return (
    <PageShell>
      <TopBar title="Breathwork" navigate={navigate} />
      <div className="text-center text-white mb-6">
        <h2 className="text-2xl font-light">{active.name}</h2>
        <p className="text-sm text-gray-300">{sessionLength} min session</p>
      </div>
      <div className="flex justify-center items-center mb-8">
        <motion.div key={phaseIndex} className="w-64 h-64 rounded-full border-4 flex items-center justify-center" style={{ borderColor: "#fff" }} animate={shouldReduceMotion ? {} : { scale: currentPhase === 'Inhale' ? 1.12 : currentPhase === 'Exhale' ? 0.9 : 1 }} transition={{ duration: 1 }}>
          <div className="text-center text-white">
            <div className="text-3xl mb-2">{currentPhase}</div>
            <div className="text-sm text-gray-200">{currentSeconds}s</div>
            <div className="text-xs text-gray-300 mt-2">{Math.floor(elapsed/60)}:{String(elapsed%60).padStart(2,'0')} / {sessionLength}:00</div>
          </div>
        </motion.div>
      </div>
      <div className="flex justify-center gap-4 mb-8">
        <button onClick={() => { if (!isRunning) unlockAudio(); setIsRunning((v) => !v); }} className="px-6 py-3 rounded-xl border border-white/40 text-white flex items-center gap-2">
          {isRunning ? <Pause size={18}/> : <Play size={18}/>} {isRunning ? 'Pause' : 'Start'}
        </button>
        <button onClick={() => { setPhaseIndex(0); setElapsed(0); }} className="px-6 py-3 rounded-xl border border-white/40 text-white flex items-center gap-2">
          <RotateCcw size={18}/>Restart
        </button>
      </div>
      <div className="grid grid-cols-2 gap-3 mb-6">
        {Object.entries(TECHNIQUES).map(([id, t]) => (
          <button key={id} onClick={() => setTechnique(id)} className={`p-3 rounded-2xl border ${technique===id?'bg-white/30 text-white':'bg-white/10 text-gray-200'} hover:bg-white/20`}>
            {t.name}
          </button>
        ))}
      </div>
      <div className="flex justify-center gap-3">
        {[1, 3, 5, 10].map((min) => (
          <button key={min} onClick={() => setSessionLength(min)} className={`px-4 py-2 rounded-full border ${sessionLength===min?'bg-white/30 text-white':'bg-transparent text-gray-300'}`}>{min} min</button>
        ))}
      </div>
    </PageShell>
  );
}

const App = () => {
  const shouldReduceMotion = useReducedMotion();
  const [route, setRoute] = useState(() => getRouteFromHash());
  const [darkMode, setDarkMode] = useState(false);
  const [sessions, setSessions] = useState(() => { try { return JSON.parse(localStorage.getItem(SESS_KEY) || '[]'); } catch { return []; } });
  const [journal, setJournal] = useState(() => { try { return localStorage.getItem(JOURNAL_KEY) || ''; } catch { return ''; } });
  useEffect(() => { try { localStorage.setItem(SESS_KEY, JSON.stringify(sessions)); } catch {} }, [sessions]);
  useEffect(() => { try { localStorage.setItem(JOURNAL_KEY, journal); } catch {} }, [journal]);

  useEffect(() => {
    const onHash = () => setRoute(getRouteFromHash());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  const navigate = useCallback((path) => (window.location.hash = path), []);

  const PageShell = ({ children }) => (
    <div className="min-h-screen p-8" style={GRADIENT}>
      <main className="max-w-2xl mx-auto pb-24">{children}</main>
    </div>
  );

  if (route === "/welcome") {
    return (
      <PageShell>
        <div className="text-center text-white">
          <motion.div className="w-20 h-20 mx-auto mb-6 rounded-full border-4 border-white" animate={shouldReduceMotion ? {} : { rotate: 360 }} transition={{ repeat: Infinity, duration: 8, ease: "linear" }} />
          <h1 className="text-4xl font-light mb-1">Chug</h1>
          <p className="text-lg text-gray-200">Your Calm Companion</p>
          <button onClick={() => navigate("/home")} className="mt-6 w-full py-4 px-8 rounded-xl bg-white/20 text-white border border-white/30">Chug Time</button>
        </div>
      </PageShell>
    );
  }

  const TopBar = ({ title }) => (
    <header className="flex items-center justify-between mb-8 text-white">
      <button onClick={() => navigate("/home")}><ArrowLeft size={18} /></button>
      <h1 className="text-lg font-medium">{title}</h1>
      <button onClick={() => setDarkMode(!darkMode)}>{darkMode ? <Sun size={18} /> : <Moon size={18} />}</button>
    </header>
  );

  if (route === "/home") {
    return (
      <PageShell>
        <TopBar title="Home" />
        <div className="grid grid-cols-2 gap-4 text-white">
          <button onClick={() => navigate("/journal")} className="p-6 rounded-2xl border border-white/30 bg-white/10 hover:bg-white/20"><BookOpen size={20}/> Journal</button>
          <button onClick={() => navigate("/stats")} className="p-6 rounded-2xl border border-white/30 bg-white/10 hover:bg-white/20"><BarChart3 size={20}/> Stats</button>
          <button onClick={() => navigate("/breathe")} className="p-6 rounded-2xl border border-white/30 bg-white/10 hover:bg-white/20"><Wind size={20}/> Breathe</button>
          <button onClick={() => navigate("/settings")} className="p-6 rounded-2xl border border-white/30 bg-white/10 hover:bg-white/20"><Settings size={20}/> Settings</button>
        </div>
      </PageShell>
    );
  }

  if (route === "/journal") {
    return (
      <PageShell>
        <TopBar title="Journal" />
        <div className="text-white space-y-4">
          <textarea
            value={journal}
            onChange={(e) => setJournal(e.target.value)}
            className="w-full h-64 p-4 rounded-2xl bg-white/10 border border-white/30 text-white placeholder-gray-400 focus:outline-none"
            placeholder="Write your reflections and mindfulness notes here..."
          />
          <button onClick={() => { try { localStorage.setItem(JOURNAL_KEY, journal); } catch {} }} className="px-6 py-3 rounded-xl border border-white/40 text-white flex items-center gap-2 hover:bg-white/20">
            <Save size={18}/> Save Entry
          </button>
        </div>
      </PageShell>
    );
  }

  if (route === "/stats") {
    const totalMins = sessions.reduce((acc, s) => acc + (s.minutes || 0), 0);
    const totalSessions = sessions.length;
    const recent = sessions.slice(0, 10);
    return (
      <PageShell>
        <TopBar title="Stats" />
        <div className="text-white space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="p-4 rounded-2xl border border-white/30 bg-white/10">
              <div className="text-sm text-gray-300">Total Minutes</div>
              <div className="text-3xl">{totalMins}</div>
            </div>
            <div className="p-4 rounded-2xl border border-white/30 bg-white/10">
              <div className="text-sm text-gray-300">Sessions</div>
              <div className="text-3xl">{totalSessions}</div>
            </div>
          </div>
          <div className="rounded-2xl border border-white/30 bg-white/10 p-4">
            <div className="text-sm text-gray-300 mb-2">Recent</div>
            {recent.length === 0 ? (
              <div className="text-gray-300">No sessions yet.</div>
            ) : (
              <ul className="space-y-2">
                {recent.map((s) => (
                  <li key={s.at} className="flex justify-between text-sm">
                    <span className="text-gray-200">{new Date(s.at).toLocaleString()}</span>
                    <span className="text-white">{TECHNIQUES[s.technique]?.name || s.technique} · {s.minutes}m</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </PageShell>
    );
  }

  if (route === "/settings") {
    const resetAll = () => {
      try {
        localStorage.removeItem(SESS_KEY);
        localStorage.removeItem(JOURNAL_KEY);
      } catch {}
      setSessions([]);
      setJournal("");
    };
    return (
      <PageShell>
        <TopBar title="Settings" />
        <div className="text-white space-y-4">
          <div className="p-4 rounded-2xl border border-white/30 bg-white/10 flex items-center justify-between">
            <div>
              <div className="text-sm text-gray-300">Theme</div>
              <div className="text-lg">{darkMode ? 'Dark' : 'Light'} mode</div>
            </div>
            <button onClick={() => setDarkMode(!darkMode)} className="px-4 py-2 rounded-xl border border-white/40 hover:bg-white/20">Toggle</button>
          </div>
          <div className="p-4 rounded-2xl border border-white/30 bg-white/10">
            <div className="text-sm text-gray-300 mb-2">Data</div>
            <button onClick={resetAll} className="px-4 py-2 rounded-xl border border-white/40 hover:bg-white/20">Reset sessions & journal</button>
          </div>
        </div>
      </PageShell>
    );
  }

  if (route === "/breathe") {
    const onComplete = (payload) => setSessions((prev) => [{ ...payload }, ...prev]);
    return <BreatheScreen navigate={navigate} onComplete={onComplete} />;
  }

  return <PageShell><h1 className="text-center text-white">Unknown route</h1></PageShell>;
};

export default App;
