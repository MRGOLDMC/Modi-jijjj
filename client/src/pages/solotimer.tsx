import { useState, useEffect, useRef, useCallback } from "react";
import { cn } from "@/lib/utils";
import { Card, CardContent } from "@/components/ui/card";
import { Stopwatch } from "@/components/Stopwatch";
import { CubePreview } from "@/components/CubePreview";
import { History, BarChart3, ChevronLeft, Trash2, Info, Menu } from "lucide-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

function generateScramble(): string {
  const faces = ['U', 'D', 'L', 'R', 'F', 'B'];
  const modifiers = ['', "'", '2'];
  const length = 20;
  let scramble: string[] = [];
  let lastFace = -1;
  let secondLastFace = -1;

  for (let i = 0; i < length; i++) {
    let faceIdx;
    do {
      faceIdx = Math.floor(Math.random() * faces.length);
    } while (faceIdx === lastFace || (faceIdx === secondLastFace && (faceIdx % 2 === lastFace % 2)));

    secondLastFace = lastFace;
    lastFace = faceIdx;
    const modifier = modifiers[Math.floor(Math.random() * modifiers.length)];
    scramble.push(faces[faceIdx] + modifier);
  }
  return scramble.join(' ');
}

type Solve = {
  id: string;
  timeMs: number;
  timestamp: number;
  scramble: string;
  penalty: 'none' | '+2' | 'DNF';
};

export default function SoloTimer() {
  const [scramble, setScramble] = useState(generateScramble());
  const [history, setHistory] = useState<Solve[]>([]);
  const [status, setStatus] = useState<'idle' | 'inspection' | 'solving' | 'finished'>('idle');
  const [selectedSolve, setSelectedSolve] = useState<Solve | null>(null);

  const handleFinish = (timeMs: number, dnf: boolean) => {
    const newSolve: Solve = {
      id: Math.random().toString(36).substring(7),
      timeMs,
      timestamp: Date.now(),
      scramble,
      penalty: dnf ? 'DNF' : 'none'
    };
    setHistory(prev => [newSolve, ...prev]);
    setStatus('finished');
    setScramble(generateScramble());
  };

  const deleteSolve = (id: string) => {
    setHistory(prev => prev.filter(s => s.id !== id));
    if (selectedSolve?.id === id) setSelectedSolve(null);
  };

  const applyPenalty = (id: string, penalty: 'none' | '+2' | 'DNF') => {
    setHistory(prev => prev.map(s => s.id === id ? { ...s, penalty } : s));
    if (selectedSolve?.id === id) {
      setSelectedSolve(prev => prev ? { ...prev, penalty } : null);
    }
  };

  const getEffectiveTime = (solve: Solve) => {
    if (solve.penalty === 'DNF') return -1;
    return solve.timeMs + (solve.penalty === '+2' ? 2000 : 0);
  };

  const calculateAo5 = (solves: Solve[]) => {
    if (solves.length < 5) return null;
    const last5 = solves.slice(0, 5).map(s => getEffectiveTime(s));
    const dnfCount = last5.filter(t => t === -1).length;
    if (dnfCount > 1) return "DNF";
    const sorted = [...last5].sort((a, b) => a - b);
    const trimmed = sorted.slice(1, 4);
    return (trimmed.reduce((a, b) => a + b, 0) / 3 / 1000).toFixed(2) + "s";
  };

  const calculateAo12 = (solves: Solve[]) => {
    if (solves.length < 12) return null;
    const last12 = solves.slice(0, 12).map(s => getEffectiveTime(s));
    const dnfCount = last12.filter(t => t === -1).length;
    if (dnfCount > 1) return "DNF";
    const sorted = [...last12].sort((a, b) => a - b);
    const trimmed = sorted.slice(1, 11);
    return (trimmed.reduce((a, b) => a + b, 0) / 10 / 1000).toFixed(2) + "s";
  };

  const bestTime = history.length > 0 
    ? Math.min(...history.map(s => getEffectiveTime(s)).filter(t => t !== -1))
    : null;

  const SidebarContent = () => (
    <div className="h-full flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <Link href="/">
          <Button variant="ghost" size="icon" className="h-8 w-8">
            <ChevronLeft className="w-4 h-4" />
          </Button>
        </Link>
        <h1 className="text-xl font-black italic text-cyan-400 tracking-tighter">GOLDEN TIMER</h1>
        <div className="w-8" />
      </div>

      <div className="grid grid-cols-2 gap-3 shrink-0">
        <Card className="bg-white/5 border-white/10">
          <CardContent className="p-3">
            <div className="text-[10px] uppercase font-bold text-muted-foreground mb-1">Current ao5</div>
            <div className="text-lg font-mono text-cyan-400 font-bold">{calculateAo5(history) || "--"}</div>
          </CardContent>
        </Card>
        <Card className="bg-white/5 border-white/10">
          <CardContent className="p-3">
            <div className="text-[10px] uppercase font-bold text-muted-foreground mb-1">Current ao12</div>
            <div className="text-lg font-mono text-cyan-400 font-bold">{calculateAo12(history) || "--"}</div>
          </CardContent>
        </Card>
        <Card className="bg-white/5 border-white/10 col-span-2">
          <CardContent className="p-3">
            <div className="text-[10px] uppercase font-bold text-muted-foreground mb-1">Personal Best</div>
            <div className="text-xl font-mono text-primary font-bold">
              {bestTime && bestTime !== Infinity ? (bestTime / 1000).toFixed(2) + "s" : "--"}
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="flex-1 flex flex-col min-h-0">
        <div className="flex items-center gap-2 mb-4 text-xs font-bold uppercase tracking-widest text-muted-foreground/50">
          <History className="w-3 h-3" /> Solves
        </div>
        <div className="flex-1 overflow-y-auto space-y-2 pr-2">
          {history.map((solve, i) => {
            const effectiveTime = getEffectiveTime(solve);
            return (
              <div key={solve.id} className="group flex items-center justify-between p-2 bg-white/5 rounded border border-white/5 hover:bg-white/10 transition-colors">
                <div className="flex items-center gap-3">
                  <span className="text-[10px] font-mono opacity-30">#{history.length - i}</span>
                  <div className="flex flex-col">
                    <span className={cn(
                      "font-mono text-sm font-bold",
                      solve.penalty === 'DNF' ? "text-red-500" : solve.penalty === '+2' ? "text-orange-400" : "text-white"
                    )}>
                      {solve.penalty === 'DNF' ? "DNF" : (effectiveTime / 1000).toFixed(2) + "s"}
                    </span>
                  </div>
                </div>
                
                <div className="flex items-center gap-1 opacity-100 md:opacity-0 md:group-hover:opacity-100 transition-opacity">
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="h-7 w-7"
                    onClick={() => setSelectedSolve(solve)}
                  >
                    <Info className="w-3.5 h-3.5" />
                  </Button>
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    className="h-7 w-7 text-red-500 hover:text-red-400"
                    onClick={() => deleteSolve(solve.id)}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>
            );
          })}
          {history.length === 0 && (
            <div className="h-full flex flex-col items-center justify-center opacity-20 py-12">
              <BarChart3 className="w-8 h-8 mb-2" />
              <p className="text-[10px] uppercase tracking-widest">No history</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-black text-white flex flex-col md:flex-row overflow-hidden relative">
      {/* Sidebar: Desktop */}
      <aside className="hidden md:flex w-80 border-r border-white/10 bg-zinc-950 p-4 flex-col gap-6 overflow-y-auto">
        <SidebarContent />
      </aside>

      {/* Mobile Drawer Trigger */}
      <div className="md:hidden absolute top-4 left-4 z-50">
        <Sheet>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="h-10 w-10 bg-zinc-950 border border-white/10">
              <Menu className="w-5 h-5 text-cyan-400" />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-[300px] bg-zinc-950 border-white/10 text-white p-4">
            <SheetHeader className="mb-6">
              <SheetTitle className="text-left font-black italic text-cyan-400 tracking-tighter">GOLDEN TIMER</SheetTitle>
            </SheetHeader>
            <SidebarContent />
          </SheetContent>
        </Sheet>
      </div>

      {/* Main Timer Area */}
      <main className="flex-1 flex flex-col items-center justify-between p-4 md:p-8 relative">
        <div className="w-full max-w-4xl flex flex-col items-center gap-6 mt-16 md:mt-0">
          <div className="text-center space-y-4">
            <div className="text-[10px] uppercase font-bold tracking-[0.3em] text-muted-foreground/40">3x3x3 Scramble</div>
            <div className="text-xl md:text-2xl font-mono leading-relaxed max-w-2xl px-4">
              {scramble}
            </div>
          </div>
        </div>

        <div className="flex-1 flex items-center justify-center w-full">
          <Stopwatch 
            status={status}
            onStart={(type) => {
              setStatus(type === 'inspection' ? 'inspection' : 'solving');
            }}
            onFinish={handleFinish}
            className="scale-125 md:scale-[2]"
          />
        </div>

        <div className="w-full max-w-4xl flex items-end justify-between shrink-0">
          <div className="flex flex-col gap-2 opacity-40 hidden md:flex">
            <div className="text-[10px] uppercase font-bold tracking-widest">Session Statistics</div>
            <div className="font-mono text-sm">Mean: {(history.length > 0 ? history.reduce((a, b) => a + (getEffectiveTime(b) === -1 ? 0 : getEffectiveTime(b)), 0) / history.filter(s => s.penalty !== 'DNF').length / 1000 : 0).toFixed(2)}s</div>
            <div className="font-mono text-sm">Solves: {history.length}</div>
          </div>
          
          <div className="w-full flex justify-center md:justify-end scale-75 md:scale-100 origin-bottom">
            <CubePreview scramble={scramble} />
          </div>
        </div>
      </main>

      {/* Solve Detail Dialog */}
      <Dialog open={!!selectedSolve} onOpenChange={(open) => !open && setSelectedSolve(null)}>
        <DialogContent className="bg-zinc-950 border-white/10 text-white sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-black italic text-xl tracking-tight text-cyan-400">SOLVE DETAILS</DialogTitle>
            <DialogDescription className="text-zinc-500 font-mono text-xs">
              {selectedSolve && new Date(selectedSolve.timestamp).toLocaleString()}
            </DialogDescription>
          </DialogHeader>

          {selectedSolve && (
            <div className="space-y-6 pt-4">
              <div className="flex items-center justify-between">
                <div className="text-4xl font-mono font-black">
                  {selectedSolve.penalty === 'DNF' ? "DNF" : (getEffectiveTime(selectedSolve) / 1000).toFixed(2) + "s"}
                </div>
                <div className="flex gap-2">
                  <Button 
                    variant={selectedSolve.penalty === 'none' ? 'default' : 'outline'}
                    size="sm"
                    className="h-8 font-bold"
                    onClick={() => applyPenalty(selectedSolve.id, 'none')}
                  >
                    OK
                  </Button>
                  <Button 
                    variant={selectedSolve.penalty === '+2' ? 'default' : 'outline'}
                    size="sm"
                    className="h-8 font-bold border-orange-500/50 text-orange-400"
                    onClick={() => applyPenalty(selectedSolve.id, '+2')}
                  >
                    +2
                  </Button>
                  <Button 
                    variant={selectedSolve.penalty === 'DNF' ? 'destructive' : 'outline'}
                    size="sm"
                    className="h-8 font-bold"
                    onClick={() => applyPenalty(selectedSolve.id, 'DNF')}
                  >
                    DNF
                  </Button>
                </div>
              </div>

              <div className="space-y-2">
                <div className="text-[10px] uppercase font-bold tracking-widest text-zinc-500">Scramble Used</div>
                <Card className="bg-white/5 border-white/10 p-4">
                  <div className="font-mono text-sm leading-relaxed tracking-wider">
                    {selectedSolve.scramble}
                  </div>
                </Card>
              </div>

              <div className="flex justify-between items-center gap-4">
                <div className="scale-75 origin-left">
                  <CubePreview scramble={selectedSolve.scramble} />
                </div>
                <Button 
                  variant="ghost" 
                  className="text-red-500 hover:text-red-400"
                  onClick={() => deleteSolve(selectedSolve.id)}
                >
                  <Trash2 className="w-4 h-4 mr-2" />
                  Delete Solve
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
