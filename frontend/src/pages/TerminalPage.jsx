import React, { useState, useRef, useEffect } from 'react';
import { Terminal as TerminalIcon, Send, RefreshCw, Trash2, ShieldAlert } from 'lucide-react';
import { terminalApi } from '../services/api';

export default function TerminalPage() {
  const [command, setCommand] = useState('');
  const [history, setHistory] = useState([
    { type: 'system', content: 'IT Infrastructure Monitor — Secure Remote PowerShell Terminal' },
    { type: 'system', content: 'Connection: Active (Micro-Agent on DC)' },
    { type: 'system', content: 'Type "help" for common commands.' },
  ]);
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [history]);

  const handleExecute = async (e) => {
    e.preventDefault();
    if (!command.trim() || isLoading) return;

    const cmd = command.trim();
    setCommand('');
    
    // Add command to history
    setHistory(prev => [...prev, { type: 'command', content: `PS C:\\Users\\Administrator> ${cmd}` }]);
    setIsLoading(true);

    try {
      const res = await terminalApi.execute(cmd);
      const result = res.data.data; // The actual response from Micro-Agent
      
      if (result.success) {
        setHistory(prev => [...prev, { type: 'output', content: result.output || 'Command completed with no output.' }]);
      } else {
        setHistory(prev => [...prev, { type: 'error', content: `Error: ${result.error}` }]);
      }
    } catch (err) {
      setHistory(prev => [...prev, { type: 'error', content: `Fatal: ${err.message}` }]);
    } finally {
      setIsLoading(false);
    }
  };

  const clearHistory = () => {
    setHistory([
      { type: 'system', content: 'Terminal history cleared.' },
      { type: 'system', content: 'Connection: Active (Micro-Agent on DC)' }
    ]);
  };

  return (
    <div className="h-[calc(100vh-140px)] flex flex-col gap-5 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-white flex items-center gap-3">
            <TerminalIcon className="w-8 h-8 text-primary" />
            Remote Terminal
          </h1>
          <p className="text-muted-foreground mt-1 text-sm">Execute PowerShell commands directly on the Domain Controller.</p>
        </div>
        <button 
          onClick={clearHistory}
          className="flex items-center gap-2 px-4 py-2 bg-secondary/50 hover:bg-secondary text-muted-foreground hover:text-white rounded-md transition-all border border-border/50 text-sm"
        >
          <Trash2 className="w-4 h-4" />
          Clear Terminal
        </button>
      </div>

      {/* Terminal Area */}
      <div className="flex-1 bg-black/80 rounded-2xl border border-border/40 flex flex-col overflow-hidden shadow-2xl relative">
        {/* Terminal Header */}
        <div className="px-4 py-2 bg-secondary/20 border-b border-border/20 flex items-center justify-between">
          <div className="flex gap-1.5">
            <div className="w-3 h-3 rounded-full bg-red-500/30" />
            <div className="w-3 h-3 rounded-full bg-yellow-500/30" />
            <div className="w-3 h-3 rounded-full bg-green-500/30" />
          </div>
          <div className="text-[10px] uppercase tracking-widest text-muted-foreground font-bold">powershell.exe — administrator</div>
          <div className="w-10" />
        </div>

        {/* Console Content */}
        <div 
          ref={scrollRef}
          className="flex-1 p-6 font-mono text-sm overflow-y-auto space-y-3 custom-scrollbar scroll-smooth"
        >
          {history.map((line, i) => (
            <div key={i} className={
              line.type === 'system' ? 'text-primary/70 italic' :
              line.type === 'command' ? 'text-white font-bold' :
              line.type === 'error' ? 'text-red-400 bg-red-500/5 p-2 rounded border border-red-500/20' :
              'text-emerald-400/90 whitespace-pre-wrap leading-relaxed'
            }>
              {line.content}
            </div>
          ))}
          {isLoading && (
            <div className="flex items-center gap-2 text-primary animate-pulse">
              <RefreshCw className="w-4 h-4 animate-spin" />
              Executing remote process...
            </div>
          )}
        </div>

        {/* Input Area */}
        <form 
          onSubmit={handleExecute}
          className="p-4 bg-secondary/10 border-t border-border/20 flex items-center gap-4"
        >
          <span className="text-primary font-bold">PS &gt;</span>
          <input 
            autoFocus
            className="flex-1 bg-transparent border-none outline-none text-white font-mono placeholder:text-muted-foreground/30"
            placeholder="Enter PowerShell command (e.g., Get-Service, Get-Process)..."
            value={command}
            onChange={(e) => setCommand(e.target.value)}
            disabled={isLoading}
          />
          <button 
            type="submit"
            disabled={!command.trim() || isLoading}
            className="p-2 rounded-lg bg-primary text-primary-foreground hover:opacity-90 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>

      {/* Warning Footer */}
      <div className="p-4 bg-red-500/5 border border-red-500/20 rounded-xl flex items-center gap-4">
        <div className="p-2 bg-red-500/10 rounded-lg">
          <ShieldAlert className="w-5 h-5 text-red-400" />
        </div>
        <div>
          <h4 className="text-sm font-bold text-red-400">Security Warning</h4>
          <p className="text-xs text-red-400/60 mt-0.5">
            Commands are executed with SYSTEM privileges on the Domain Controller. All actions are logged and audited.
            Avoid destructive commands like <code className="bg-red-500/10 px-1 rounded text-red-300">Remove-Item</code> or <code className="bg-red-500/10 px-1 rounded text-red-300">Stop-Process</code> on critical services.
          </p>
        </div>
      </div>
    </div>
  );
}
