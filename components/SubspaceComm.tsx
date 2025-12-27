import React, { useState, useRef, useEffect } from 'react';
import { subspaceChat, analyzeFile } from '../services/geminiService';
import { readFileAsBase64, readFileAsText } from '../services/fileService';
import { ChatMessage, AuditScenario, GeminiModel, FileAttachment } from '../types';

interface SubspaceCommProps {
  scenario: AuditScenario | null;
  isApiKeySet: boolean;
}

const SubspaceComm: React.FC<SubspaceCommProps> = ({ scenario, isApiKeySet }) => {
  const [mode, setMode] = useState<'chat' | 'doc'>('chat');
  const [messages, setMessages] = useState<ChatMessage[]>([{ id: 'init', role: 'model', text: 'Subspace link established.', timestamp: Date.now() }]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [model, setModel] = useState<string>(GeminiModel.FLASH);
  
  // Doc Mode
  const [file, setFile] = useState<FileAttachment | null>(null);
  const [docText, setDocText] = useState(''); // Editable text
  const [docPrompt, setDocPrompt] = useState('Critique this document against ISO 13485:2016.');

  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || !isApiKeySet) return;
    const userMsg: ChatMessage = { id: Date.now().toString(), role: 'user', text: input, timestamp: Date.now() };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const history = messages.map(m => ({ role: m.role, parts: [{ text: m.text }] }));
      const context = scenario 
        ? `Audit: ${scenario.title}. Findings: ${JSON.stringify(scenario.findings)}`
        : "No active audit.";
      
      const responseText = await subspaceChat(history, input, context, model);
      setMessages(prev => [...prev, { id: (Date.now() + 1).toString(), role: 'model', text: responseText, timestamp: Date.now() }]);
    } catch (e) {
      setMessages(prev => [...prev, { id: (Date.now() + 1).toString(), role: 'system', text: "Error: " + (e as Error).message, timestamp: Date.now() }]);
    } finally { setLoading(false); }
  };

  const handleDocUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
       const f = e.target.files[0];
       // For editing, we prefer text. If binary, we store base64 but can't edit text easily without parsing.
       // We'll try to read as text first if text type.
       if (f.type.includes('text') || f.name.endsWith('.md') || f.name.endsWith('.json')) {
         const t = await readFileAsText(f);
         setDocText(t);
         setFile({ name: f.name, type: f.type, data: '' });
       } else {
         const b64 = await readFileAsBase64(f);
         setFile(b64);
         setDocText(`[Binary File Loaded: ${f.name}]\n(Content not directly editable, but prompts will apply to file content)`);
       }
    }
  };

  const handleDocPrompt = async () => {
    if (!isApiKeySet) return;
    setLoading(true);
    try {
       // If we have docText that was edited (and it's not the placeholder), send that.
       // If it's a PDF (binary), send the base64.
       let result = "";
       if (file && !file.type.includes('text') && !file.name.endsWith('.md')) {
          result = await analyzeFile(file.data, file.type, docPrompt, model);
       } else {
          // Treat docText as the file content
          result = await analyzeFile(btoa(docText), 'text/plain', docPrompt, model);
       }
       setMessages(prev => [...prev, { id: Date.now().toString(), role: 'user', text: `[DOC PROMPT] ${docPrompt}`, timestamp: Date.now() }]);
       setMessages(prev => [...prev, { id: (Date.now()+1).toString(), role: 'model', text: result, timestamp: Date.now() }]);
       setMode('chat'); // Switch to chat to see result
    } catch(e) {
       console.error(e);
    } finally { setLoading(false); }
  };

  return (
    <div className="p-6 h-full flex flex-col font-lcars">
      <div className="flex justify-between border-b-2 border-lcars-blue pb-2 mb-4">
         <h2 className="text-4xl text-lcars-blue uppercase">Subspace Comm</h2>
         <div className="flex gap-2">
            <button onClick={() => setMode('chat')} className={`px-4 ${mode === 'chat' ? 'bg-lcars-blue text-black' : 'border border-lcars-blue text-lcars-blue'}`}>CHAT</button>
            <button onClick={() => setMode('doc')} className={`px-4 ${mode === 'doc' ? 'bg-lcars-blue text-black' : 'border border-lcars-blue text-lcars-blue'}`}>DOCS</button>
         </div>
      </div>
      
      {mode === 'chat' ? (
        <div className="flex-1 flex flex-col bg-lcars-panel/80 border border-lcars-blue rounded-xl overflow-hidden relative">
          <div ref={scrollRef} className="flex-1 overflow-y-auto p-6 space-y-4">
            {messages.map((msg) => (
              <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[80%] p-4 rounded-xl font-mono text-sm leading-relaxed ${msg.role === 'user' ? 'bg-lcars-blue/20 border-r-4 border-lcars-blue' : 'bg-lcars-orange/20 border-l-4 border-lcars-orange'}`}>
                  {msg.text}
                </div>
              </div>
            ))}
            {loading && <div className="text-lcars-gold animate-pulse text-xs">&gt; PROCESSING...</div>}
          </div>
          <div className="p-4 bg-black border-t border-lcars-blue/30 flex gap-4">
            <input type="text" value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleSend()} placeholder="Transmit query..." className="flex-1 bg-lcars-panel border border-lcars-gray p-3 text-white font-mono focus:outline-none focus:border-lcars-gold" />
            <button onClick={handleSend} disabled={loading} className="bg-lcars-blue text-black font-bold px-6 py-2 uppercase hover:bg-blue-400 transition-colors rounded-r-lg">Transmit</button>
          </div>
        </div>
      ) : (
        <div className="flex-1 flex flex-col gap-4">
           <div className="flex gap-4">
              <input type="file" onChange={handleDocUpload} className="text-sm text-gray-400" />
              <select value={model} onChange={e => setModel(e.target.value)} className="bg-black border border-lcars-blue text-white px-2">
                 <option value={GeminiModel.FLASH}>Flash</option>
                 <option value={GeminiModel.PRO}>Pro</option>
              </select>
           </div>
           
           <div className="flex-1 flex gap-4">
              <div className="w-1/2 flex flex-col">
                 <label className="text-lcars-gold mb-1">DOCUMENT PREVIEW / EDITOR</label>
                 <textarea value={docText} onChange={e => setDocText(e.target.value)} className="flex-1 bg-white/5 border border-lcars-blue p-4 font-mono text-sm text-white resize-none" />
              </div>
              <div className="w-1/2 flex flex-col">
                 <label className="text-lcars-gold mb-1">PROMPT CONFIG</label>
                 <textarea value={docPrompt} onChange={e => setDocPrompt(e.target.value)} className="h-32 bg-black border border-lcars-gold p-4 font-mono text-sm text-white mb-4" />
                 <button onClick={handleDocPrompt} disabled={loading} className="bg-lcars-red text-black font-bold py-4 rounded-lg uppercase text-xl hover:bg-red-400">{loading ? 'Processing' : 'Execute on Doc'}</button>
              </div>
           </div>
        </div>
      )}
    </div>
  );
};

export default SubspaceComm;