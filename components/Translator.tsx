import React, { useState } from 'react';
import { translateAuditText } from '../services/geminiService';

interface TranslatorProps {
  isApiKeySet: boolean;
}

const Translator: React.FC<TranslatorProps> = ({ isApiKeySet }) => {
  const [input, setInput] = useState('');
  const [targetLang, setTargetLang] = useState('Spanish');
  const [output, setOutput] = useState('');
  const [loading, setLoading] = useState(false);

  const handleTranslate = async () => {
    if (!isApiKeySet || !input) return;
    setLoading(true);
    try {
      const result = await translateAuditText(input, targetLang);
      setOutput(result);
    } catch (e) {
      setOutput("Translation Error: " + (e as Error).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-6 h-full flex flex-col font-lcars">
      <h2 className="text-4xl mb-6 border-b-2 border-lcars-purple pb-2 text-lcars-purple uppercase">
        Universal Translator
      </h2>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 h-full">
        {/* Input Panel */}
        <div className="flex flex-col h-full">
          <div className="flex justify-between items-end mb-2">
            <label className="text-lcars-blue text-xl uppercase">Source Data</label>
            <select 
              value={targetLang}
              onChange={(e) => setTargetLang(e.target.value)}
              className="bg-black text-lcars-gold border border-lcars-gold px-2 py-1 font-mono uppercase"
            >
              <option value="Spanish">Spanish</option>
              <option value="German">German</option>
              <option value="French">French</option>
              <option value="Japanese">Japanese</option>
              <option value="Chinese (Traditional)">Chinese (Traditional)</option>
              <option value="Klingon">Klingon (Beta)</option>
            </select>
          </div>
          <textarea 
            value={input}
            onChange={(e) => setInput(e.target.value)}
            className="flex-1 bg-lcars-panel/50 border border-lcars-blue p-4 text-white font-mono resize-none focus:outline-none focus:border-lcars-gold rounded-tl-xl"
            placeholder="Enter audit finding or procedure text..."
          />
        </div>

        {/* Output Panel */}
        <div className="flex flex-col h-full relative">
          <label className="text-lcars-orange text-xl uppercase mb-2">Translation Output</label>
          <div className="flex-1 bg-lcars-panel/50 border border-lcars-orange p-4 text-white font-mono rounded-br-xl relative overflow-auto">
            {loading ? (
              <div className="absolute inset-0 flex items-center justify-center">
                 <div className="w-16 h-16 border-4 border-lcars-orange border-t-transparent rounded-full animate-spin"></div>
              </div>
            ) : (
              output
            )}
          </div>
          <button 
            onClick={handleTranslate}
            disabled={loading}
            className="absolute top-1/2 -left-4 transform -translate-y-1/2 -translate-x-1/2 bg-lcars-red text-black p-4 rounded-full font-bold shadow-[0_0_15px_rgba(204,0,0,0.6)] hover:scale-110 transition-transform z-10"
          >
            EXEC
          </button>
        </div>
      </div>
    </div>
  );
};

export default Translator;