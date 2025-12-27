import React, { useState } from 'react';
import { generateAuditScenario, analyzeFile } from '../services/geminiService';
import { readFileAsBase64 } from '../services/fileService';
import { AuditScenario, FileAttachment, GeminiModel } from '../types';
import ReactMarkdown from 'react-markdown';

interface HolodeckProps {
  onScenarioGenerated: (scenario: AuditScenario) => void;
  isApiKeySet: boolean;
}

const Holodeck: React.FC<HolodeckProps> = ({ onScenarioGenerated, isApiKeySet }) => {
  const [mode, setMode] = useState<'simulation' | 'analysis'>('simulation');
  const [topic, setTopic] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  
  // Analysis State
  const [file, setFile] = useState<FileAttachment | null>(null);
  const [summary, setSummary] = useState('');
  const [model, setModel] = useState<string>(GeminiModel.PRO);
  const [prompt, setPrompt] = useState('Create a comprehensive summary of this document (2000-3000 words). Focus on compliance risks, non-conformities, and quality objectives.');

  const handleSimulate = async () => {
    if (!isApiKeySet) { setError("Authorization Required"); return; }
    if (!topic) return;
    setLoading(true); setError('');
    try {
      const resultStr = await generateAuditScenario(topic, model);
      const resultJson = JSON.parse(resultStr);
      onScenarioGenerated({
        id: `SIM-${Math.floor(Math.random() * 10000)}`,
        title: resultJson.title,
        industry: resultJson.industry,
        findings: resultJson.findings,
        timestamp: new Date().toISOString()
      });
    } catch (e) { setError("Simulation Failed: " + (e as Error).message); } finally { setLoading(false); }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      try {
        const f = await readFileAsBase64(e.target.files[0]);
        setFile(f);
      } catch (err) { setError("Upload Failed"); }
    }
  };

  const handleAnalyze = async () => {
    if (!file || !isApiKeySet) return;
    setLoading(true);
    try {
      const result = await analyzeFile(file.data, file.type, prompt, model);
      setSummary(result);
    } catch (e) { setError("Analysis Failed: " + (e as Error).message); } finally { setLoading(false); }
  };

  return (
    <div className="p-6 h-full flex flex-col font-lcars text-lcars-orange overflow-hidden">
      <div className="flex justify-between items-end border-b-2 border-lcars-orange pb-2 mb-6">
        <h2 className="text-4xl uppercase">Holodeck</h2>
        <div className="flex gap-2">
           <button onClick={() => setMode('simulation')} className={`px-4 py-1 rounded-t-lg ${mode === 'simulation' ? 'bg-lcars-orange text-black' : 'border border-lcars-orange'}`}>SIMULATION</button>
           <button onClick={() => setMode('analysis')} className={`px-4 py-1 rounded-t-lg ${mode === 'analysis' ? 'bg-lcars-orange text-black' : 'border border-lcars-orange'}`}>FILE ANALYSIS</button>
        </div>
      </div>

      <div className="mb-4 flex items-center gap-4">
        <label className="text-lcars-blue uppercase">Processing Core:</label>
        <select value={model} onChange={(e) => setModel(e.target.value)} className="bg-black border border-lcars-blue text-lcars-blue px-2 py-1 font-mono text-sm">
          <option value={GeminiModel.FLASH}>Flash (Speed)</option>
          <option value={GeminiModel.PRO}>Pro (Reasoning)</option>
        </select>
      </div>
      
      {mode === 'simulation' ? (
        <div className="bg-lcars-panel border border-lcars-blue/30 p-6 rounded-tr-3xl rounded-bl-3xl max-w-2xl">
          <label className="block text-xl mb-2 text-lcars-blue uppercase">Simulation Parameters</label>
          <div className="flex gap-4">
            <input type="text" value={topic} onChange={(e) => setTopic(e.target.value)} placeholder="e.g. 'IVD Software Startup'" className="flex-1 bg-black border border-lcars-blue text-white p-3 font-mono text-lg focus:outline-none focus:border-lcars-gold" />
            <button onClick={handleSimulate} disabled={loading} className={`px-8 py-3 bg-lcars-orange text-black font-bold uppercase rounded-r-xl hover:bg-orange-300 transition-colors ${loading ? 'animate-pulse' : ''}`}>
              {loading ? 'Processing...' : 'Engage'}
            </button>
          </div>
          {error && <div className="mt-4 text-lcars-red font-mono">{error}</div>}
        </div>
      ) : (
        <div className="flex-1 flex gap-6 overflow-hidden">
          {/* Left: Controls & Preview */}
          <div className="w-1/3 flex flex-col gap-4">
            <div className="bg-lcars-panel p-4 border-l-4 border-lcars-gold">
               <input type="file" onChange={handleFileUpload} accept=".pdf,.docx,.txt,.md,.json" className="block w-full text-sm text-gray-400 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-lcars-gold file:text-black hover:file:bg-yellow-400" />
            </div>
            {file && (
              <div className="flex-1 bg-white/5 border border-white/10 rounded overflow-hidden relative">
                 {file.type === 'application/pdf' ? (
                    <iframe src={`data:application/pdf;base64,${file.data}`} className="w-full h-full" />
                 ) : (
                    <div className="p-4 font-mono text-xs overflow-auto h-full text-white whitespace-pre-wrap break-all">
                       {/* Base64 preview is useless for text, in real app we'd decode. 
                           For this demo, we show a placeholder for non-pdf binary, 
                           or decode if text. 
                       */}
                       [File Loaded: {file.name}]
                       <br/>
                       (Preview available for PDF, or content sent to AI)
                    </div>
                 )}
              </div>
            )}
            <textarea value={prompt} onChange={e => setPrompt(e.target.value)} className="h-32 bg-black border border-lcars-gold p-2 text-white font-mono text-sm" />
            <button onClick={handleAnalyze} disabled={loading} className="bg-lcars-gold text-black font-bold py-2 uppercase rounded-full">{loading ? 'Analyzing...' : 'Execute Analysis'}</button>
          </div>

          {/* Right: Output */}
          <div className="flex-1 bg-lcars-panel/50 border border-lcars-purple p-6 overflow-auto rounded-xl">
             <h3 className="text-lcars-purple text-xl uppercase mb-4 sticky top-0 bg-black/80 p-2">Analysis Result</h3>
             <div className="markdown-body">
                <ReactMarkdown>{summary}</ReactMarkdown>
             </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Holodeck;