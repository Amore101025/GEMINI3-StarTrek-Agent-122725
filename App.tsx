import React, { useState, useEffect } from 'react';
import Starfield from './components/Starfield';
import LcarsButton from './components/LcarsButton';
import Holodeck from './components/Holodeck';
import Translator from './components/Translator';
import SubspaceComm from './components/SubspaceComm';
import NoteKeeper from './components/NoteKeeper';
import { initializeGemini } from './services/geminiService';
import { AppView, AuditScenario, MOCK_SCENARIO } from './types';
import { marked } from 'https://cdn.jsdelivr.net/npm/marked/lib/marked.esm.js';

// Inject marked into window for the raw html preview in NoteKeeper
(window as any).marked = marked;

// Helper to check for simulated environment variable (in a real build, this would be process.env.REACT_APP_etc)
const getEnvApiKey = () => {
  return process.env.API_KEY || process.env.REACT_APP_API_KEY || process.env.VITE_API_KEY || '';
};

const App: React.FC = () => {
  const [apiKey, setApiKey] = useState(getEnvApiKey());
  const [view, setView] = useState<AppView>(AppView.DASHBOARD);
  const [scenario, setScenario] = useState<AuditScenario | null>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  // Initialize if key is present on load
  useEffect(() => {
    if (apiKey) {
      initializeGemini(apiKey);
    }
  }, [apiKey]);

  const handleApiKeyChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const key = e.target.value;
    setApiKey(key);
    if (key) initializeGemini(key);
  };

  const hasEnvKey = !!getEnvApiKey();

  // Dashboard Component (Internal)
  const Dashboard = () => (
    <div className="p-8 font-lcars text-white h-full overflow-y-auto">
      <h1 className="text-6xl text-lcars-orange mb-8 uppercase tracking-tighter">
        AuditFlow <span className="text-3xl text-lcars-gold align-top">NCC-1701</span>
      </h1>
      
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Status Panel */}
        <div className="col-span-2 bg-lcars-panel/80 border-t-4 border-lcars-purple rounded-br-3xl p-6">
          <h3 className="text-2xl text-lcars-purple mb-4">Active Mission Status</h3>
          {scenario ? (
            <div>
              <div className="flex justify-between items-baseline mb-4">
                <span className="text-3xl">{scenario.title}</span>
                <span className="text-lcars-gray font-mono">{scenario.id}</span>
              </div>
              <div className="space-y-4">
                {scenario.findings.map(f => (
                  <div key={f.id} className="bg-white/5 border-l-4 border-lcars-red p-4">
                    <div className="flex justify-between text-lcars-red font-bold mb-1">
                      <span>{f.type}</span>
                      <span>{f.clause}</span>
                    </div>
                    <p className="font-mono text-sm leading-relaxed">{f.description}</p>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="text-lcars-gray text-xl italic p-8 text-center border-2 border-dashed border-lcars-gray/30 rounded-xl">
              NO ACTIVE AUDIT SIMULATION LOADED. ENGAGE HOLODECK.
            </div>
          )}
        </div>

        {/* Data Panel */}
        <div className="bg-lcars-panel/80 border-t-4 border-lcars-gold rounded-bl-3xl p-6 flex flex-col gap-4">
          <h3 className="text-2xl text-lcars-gold mb-2">System Diagnostics</h3>
          <div className="flex justify-between items-center border-b border-white/10 pb-2">
            <span>API Link</span>
            <span className={apiKey ? "text-lcars-blue" : "text-lcars-red"}>
              {apiKey ? "ONLINE" : "OFFLINE"}
            </span>
          </div>
          
          {!hasEnvKey && (
             <div className="mt-auto">
               <label className="text-xs uppercase text-lcars-orange mb-1 block">Authorization Key</label>
               <input 
                type="password" 
                value={apiKey}
                onChange={handleApiKeyChange}
                placeholder="Enter Gemini API Key"
                className="w-full bg-black border border-lcars-orange text-lcars-orange px-3 py-2 font-mono text-sm focus:outline-none focus:bg-orange-900/20"
               />
             </div>
          )}
          
          <div className="grid grid-cols-2 gap-2 mt-4">
             <div className="h-16 bg-lcars-blue/20 rounded flex items-center justify-center text-2xl font-bold font-mono">
                {scenario ? scenario.findings.length : 0}
             </div>
             <div className="h-16 bg-lcars-red/20 rounded flex items-center justify-center text-xs text-center p-2 uppercase">
                Active NCs
             </div>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex h-screen w-full bg-lcars-bg overflow-hidden relative selection:bg-lcars-orange selection:text-black">
      <Starfield />
      
      {/* LCARS Sidebar */}
      <div className={`
        flex-shrink-0 flex flex-col transition-all duration-300 z-10
        ${isSidebarOpen ? 'w-64' : 'w-16'}
      `}>
        {/* Top Elbow */}
        <div className="h-32 bg-lcars-panel pl-4 pt-4 flex flex-col">
           <div className="h-8 bg-lcars-gold rounded-l-full w-full mb-2"></div>
           <div className="flex-1 flex">
             <div className="w-8 bg-lcars-gold h-full"></div>
             <div className="flex-1 bg-lcars-bg rounded-tl-3xl border-t-[16px] border-l-[16px] border-lcars-panel"></div>
           </div>
        </div>

        {/* Menu Items */}
        <div className="flex-1 bg-lcars-panel pl-4 pr-2 flex flex-col gap-2 py-4 overflow-y-auto">
          <LcarsButton 
            label={isSidebarOpen ? "Dashboard" : "DB"} 
            code="01" 
            color="orange" 
            active={view === AppView.DASHBOARD}
            onClick={() => setView(AppView.DASHBOARD)} 
          />
          <LcarsButton 
            label={isSidebarOpen ? "Note Keeper" : "NK"} 
            code="22" 
            color="gold" 
            active={view === AppView.NOTE_KEEPER}
            onClick={() => setView(AppView.NOTE_KEEPER)} 
          />
          <LcarsButton 
            label={isSidebarOpen ? "Holodeck" : "HD"} 
            code="47" 
            color="purple" 
            active={view === AppView.HOLODECK}
            onClick={() => setView(AppView.HOLODECK)} 
          />
          <LcarsButton 
            label={isSidebarOpen ? "Translator" : "TR"} 
            code="09" 
            color="blue" 
            active={view === AppView.TRANSLATOR}
            onClick={() => setView(AppView.TRANSLATOR)} 
          />
          <LcarsButton 
            label={isSidebarOpen ? "Subspace" : "SS"} 
            code="88" 
            color="red" 
            active={view === AppView.SUBSPACE}
            onClick={() => setView(AppView.SUBSPACE)} 
          />
        </div>

        {/* Bottom Elbow */}
        <div className="h-24 bg-lcars-panel pl-4 pb-4 flex flex-col justify-end">
           <div className="flex-1 flex items-end">
             <div className="w-8 bg-lcars-blue h-full"></div>
             <div className="flex-1 bg-lcars-bg rounded-bl-3xl border-b-[16px] border-l-[16px] border-lcars-panel"></div>
           </div>
           <div className="h-8 bg-lcars-blue rounded-l-full w-full mt-2 cursor-pointer hover:brightness-125" onClick={() => setIsSidebarOpen(!isSidebarOpen)}></div>
        </div>
      </div>

      {/* Main Content Area */}
      <main className="flex-1 relative flex flex-col h-full overflow-hidden">
        {/* Top Bar Decoration */}
        <div className="h-8 flex items-center gap-2 px-4 mt-4 mr-4">
           <div className="h-4 bg-lcars-gold w-32 rounded-full"></div>
           <div className="h-1 bg-lcars-purple flex-1"></div>
           <div className="text-lcars-gold font-mono text-xs">STARDATE 47988.2</div>
        </div>

        {/* Content View */}
        <div className="flex-1 overflow-hidden relative z-0 p-2">
          <div className="w-full h-full bg-black/40 backdrop-blur-sm border border-white/10 rounded-2xl shadow-2xl overflow-hidden">
            {view === AppView.DASHBOARD && <Dashboard />}
            {view === AppView.NOTE_KEEPER && <NoteKeeper isApiKeySet={!!apiKey} />}
            {view === AppView.HOLODECK && (
              <Holodeck 
                isApiKeySet={!!apiKey}
                onScenarioGenerated={(s) => {
                  setScenario(s);
                  setView(AppView.DASHBOARD);
                }} 
              />
            )}
            {view === AppView.TRANSLATOR && <Translator isApiKeySet={!!apiKey} />}
            {view === AppView.SUBSPACE && <SubspaceComm scenario={scenario} isApiKeySet={!!apiKey} />}
          </div>
        </div>
      </main>
    </div>
  );
};

export default App;