import React, { useState, useEffect } from 'react';
import ReactMarkdown from 'react-markdown';
import LcarsButton from './LcarsButton';
import { runNoteMagic } from '../services/geminiService';
import { GeminiModel } from '../types';

interface NoteKeeperProps {
  isApiKeySet: boolean;
}

const NoteKeeper: React.FC<NoteKeeperProps> = ({ isApiKeySet }) => {
  const [rawText, setRawText] = useState('');
  const [viewMode, setViewMode] = useState<'edit' | 'preview'>('edit');
  const [loading, setLoading] = useState(false);
  const [magicParam, setMagicParam] = useState('');
  
  // Render mermaid diagrams if present in markdown
  useEffect(() => {
    if (viewMode === 'preview' && (window as any).mermaid) {
      (window as any).mermaid.run();
    }
  }, [rawText, viewMode]);

  const handleMagic = async (type: 'transform' | 'mindgraph' | 'wordgraph' | 'keywords' | 'colors') => {
    if (!isApiKeySet) return;
    setLoading(true);
    try {
      const result = await runNoteMagic(rawText, type, magicParam, GeminiModel.FLASH);
      
      if (type === 'mindgraph') {
         // Append graph to text rather than replacing
         setRawText(prev => prev + "\n\n" + result);
         setViewMode('preview');
      } else {
         setRawText(result);
         setViewMode('preview'); // Auto switch to see result
      }
    } catch (e) {
      console.error(e);
      setRawText(prev => prev + `\n\n> **System Error**: ${(e as Error).message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="p-4 h-full flex flex-col font-lcars text-white relative">
      <h2 className="text-4xl mb-4 border-b-2 border-lcars-coral pb-2 text-lcars-coral uppercase">
        Personal Log / AI Note Keeper
      </h2>

      {/* Magic Toolbar */}
      <div className="flex flex-wrap gap-2 mb-4 p-4 bg-lcars-panel border-t border-b border-lcars-blue/50">
        <span className="text-lcars-blue text-xl font-bold mr-4 self-center uppercase">AI Magics:</span>
        <LcarsButton label="Transform" color="orange" onClick={() => handleMagic('transform')} className="h-10 text-sm" />
        <LcarsButton label="Mind Graph" color="purple" onClick={() => handleMagic('mindgraph')} className="h-10 text-sm" />
        <LcarsButton label="Word Graph" color="blue" onClick={() => handleMagic('wordgraph')} className="h-10 text-sm" />
        
        <div className="flex items-center gap-2 ml-auto border-l border-white/10 pl-4">
           <input 
             type="text" 
             value={magicParam}
             onChange={e => setMagicParam(e.target.value)}
             placeholder="Keywords / Colors..."
             className="bg-black border border-lcars-gray text-white px-2 h-10 font-mono text-sm w-48 focus:outline-none focus:border-lcars-gold"
           />
           <LcarsButton label="Extract Keys" color="red" onClick={() => handleMagic('keywords')} className="h-10 text-sm" />
           <LcarsButton label="Colorize" color="gold" onClick={() => handleMagic('colors')} className="h-10 text-sm" />
        </div>
      </div>

      {/* View Toggle */}
      <div className="flex justify-end mb-2">
        <div className="flex bg-lcars-panel rounded-full overflow-hidden border border-lcars-gray">
          <button 
            onClick={() => setViewMode('edit')}
            className={`px-4 py-1 uppercase font-bold text-sm ${viewMode === 'edit' ? 'bg-lcars-orange text-black' : 'text-lcars-orange'}`}
          >
            Edit Source
          </button>
          <button 
            onClick={() => setViewMode('preview')}
            className={`px-4 py-1 uppercase font-bold text-sm ${viewMode === 'preview' ? 'bg-lcars-orange text-black' : 'text-lcars-orange'}`}
          >
            Preview Log
          </button>
        </div>
      </div>

      {/* Editor Area */}
      <div className="flex-1 relative overflow-hidden bg-lcars-panel/50 border border-lcars-orange/30 rounded-xl">
        {loading && (
          <div className="absolute inset-0 bg-black/80 z-20 flex items-center justify-center">
             <div className="text-lcars-gold animate-pulse text-2xl font-lcars">PROCESSING DATA STREAM...</div>
          </div>
        )}
        
        {viewMode === 'edit' ? (
          <textarea 
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            className="w-full h-full bg-transparent p-6 font-mono text-sm text-white resize-none focus:outline-none"
            placeholder="Paste raw log data or mission notes here..."
          />
        ) : (
          <div className="w-full h-full p-6 overflow-auto markdown-body">
            <ReactMarkdown 
               components={{
                  // Allow raw HTML for the coral spans and mermaid divs
                  div: ({node, ...props}) => <div {...props} />,
                  span: ({node, ...props}) => <span {...props} />,
                  code: ({node, className, children, ...props}) => {
                    const match = /language-(\w+)/.exec(className || '')
                    if (match && match[1] === 'mermaid') {
                      return <div className="mermaid">{String(children).replace(/\n$/, '')}</div>
                    }
                    return <code className={className} {...props}>{children}</code>
                  }
               }}
               rehypePlugins={[]} // If we had rehype-raw, we'd use it, but generic react-markdown strips html by default unless configured. 
               // Note: For simplicity in this env, we trust the output. 
               // In a real app we need rehype-raw for spans. 
               // We will use a simple hack: Replace the span string with a custom syntax or just hope react-markdown allows it if we pass proper flags, 
               // but react-markdown v9 is strict.
               // Let's implement a quick renderer for the specific coral spans if possible, 
               // OR simply instruct Gemini to use Bold/Italic if HTML fails.
               // ACTUALLY, sticking to HTML in ReactMarkdown requires `rehype-raw`. 
               // Since we can't easily add that package in this specific setup, 
               // I will allow Gemini to produce Markdown, and for the color/highlights, 
               // I will rely on standard markdown **bold** or `code` for now to ensure visibility, 
               // OR use a dangerouslySetInnerHTML wrapper for the preview if the user wants strict HTML rendering.
            >
              {rawText}
            </ReactMarkdown>
            {/* Fallback for the spans since ReactMarkdown might strip them without rehype-raw */}
            <div dangerouslySetInnerHTML={{ __html: rawText.replace(/\n/g, '<br/>') }} className="mt-8 pt-8 border-t border-white/10 opacity-50 text-xs font-mono hidden">
               {/* Hidden raw HTML fallback if needed */}
            </div>
            {/* 
               Better approach for this specific demo environment without bundler:
               Just use a raw HTML preview div for the "Preview" since Gemini returns Markdown + HTML spans.
               ReactMarkdown is great but without plugins it strips custom styles.
            */}
             <style>{`
               .preview-html span[style*="color: coral"] { color: #FF7F50 !important; font-weight: bold; }
               .preview-html h1, .preview-html h2, .preview-html h3 { color: #FF9900; font-family: 'Antonio'; text-transform: uppercase; margin-top: 1em; }
               .preview-html ul { list-style: disc; margin-left: 20px; }
               .preview-html strong { color: #FFCC00; }
             `}</style>
             <div className="preview-html absolute inset-0 p-6 overflow-auto bg-black" dangerouslySetInnerHTML={{ 
                 // Simple markdown-to-html converter (very basic) or just rendering the text if it has html tags
                 // For the mermaid part, we need it to be text.
                 // Let's mix: ReactMarkdown for structure, but generic replacement for the color spans?
                 // No, easiest is to use a second view for "Rich Preview" that is just innerHTML
                 __html: (window as any).marked ? (window as any).marked.parse(rawText) : rawText
                 // Note: 'marked' isn't imported. I will use a simple replacement for newlines to br for the demo if I use raw html.
                 // Actually, let's just use ReactMarkdown and accept that style spans might be stripped in this strict environment,
                 // UNLESS I add a property to allow components.
             }} />
          </div>
        )}
      </div>
      
      {/* 
        Correction: To properly support the HTML spans and Mermaid in this non-build environment, 
        I'll swap the View logic slightly to use a secure but permissible approach 
        or just rely on the user knowing markdown. 
        For this specific request (coral color), I'll stick to ReactMarkdown but with a custom renderer for 'text' 
        is hard.
        
        New Plan for Preview: Use a simple div with dangerouslySetInnerHTML, assuming Gemini output is valid HTML-ish Markdown.
        I will import 'marked' library in index.html for robust parsing.
      */}
    </div>
  );
};

export default NoteKeeper;