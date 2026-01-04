import { useEffect, useState } from "react";
import { useRoute, useLocation } from "wouter";
import confetti from "canvas-confetti";
import { useGameWebSocket } from "@/hooks/use-websocket";
import { CubePreview } from "@/components/CubePreview";
import { ScrambleDisplay } from "@/components/ScrambleDisplay";
import { Stopwatch } from "@/components/Stopwatch";
import { PlayerList } from "@/components/PlayerList";
import { Leaderboard } from "@/components/Leaderboard";
import { ResultCelebration } from "@/components/ResultCelebration";
import { Button } from "@/components/ui/button";
import { Loader2, Share2, LogOut, Trophy } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";

export default function Room() {
  const [, params] = useRoute("/room/:code");
  const [location, setLocation] = useLocation();
  const { toast } = useToast();
  
  // Extract username from query params
  const searchParams = new URLSearchParams(window.location.search);
  const username = searchParams.get("username") || "";
  const roomCode = params?.code || "";

  // WebSocket Hook
  const { isConnected, room, error, actions } = useGameWebSocket(username, roomCode);
  
  // Local state for UI feedback
  const [showConfetti, setShowConfetti] = useState(false);
  const [showCelebration, setShowCelebration] = useState(false);
  const [lastPlacement, setLastPlacement] = useState<number | null>(null);

  // Redirect if missing params
  useEffect(() => {
    if (!username || !roomCode) {
      setLocation("/");
    }
  }, [username, roomCode, setLocation]);

  // Find my player object
  const me = room?.players.find(p => p.username === username);
  const myStatus = me?.status || 'idle';

  // Calculate placement when round ends (everyone finished)
  useEffect(() => {
    const allFinished = room?.players.every(p => p.status === 'finished');
    
    if (allFinished && myStatus === 'finished' && !showCelebration && me?.timeMs !== null && room) {
      const finishedPlayers = [...room.players]
        .filter(p => p.timeMs !== null)
        .sort((a, b) => {
          if (a.timeMs === -1) return 1;
          if (b.timeMs === -1) return -1;
          return a.timeMs! - b.timeMs!;
        });
      
      const myRank = finishedPlayers.findIndex(p => p.id === me?.id) + 1;
      if (myRank > 0) {
        setLastPlacement(myRank);
        setShowCelebration(true);
      }
    } else if (myStatus === 'idle') {
      setShowCelebration(false);
      setLastPlacement(null);
    }
  }, [myStatus, room, me?.id, me?.timeMs, showCelebration]);

  // Handle Confetti on finish
  useEffect(() => {
    if (myStatus === 'finished' && lastPlacement === 1 && !showConfetti) {
      setShowConfetti(true);
      const duration = 3000;
      const end = Date.now() + duration;

      const frame = () => {
        confetti({
          particleCount: 2,
          angle: 60,
          spread: 55,
          origin: { x: 0 },
          colors: ['#22c55e', '#eab308', '#3b82f6'] // Green, Yellow, Blue
        });
        confetti({
          particleCount: 2,
          angle: 120,
          spread: 55,
          origin: { x: 1 },
          colors: ['#22c55e', '#eab308', '#3b82f6']
        });

        if (Date.now() < end) {
          requestAnimationFrame(frame);
        }
      };
      frame();
    } else if (myStatus !== 'finished') {
      setShowConfetti(false);
    }
  }, [myStatus, showConfetti]);

  const handleShare = () => {
    navigator.clipboard.writeText(roomCode);
    toast({
      title: "Room Code Copied!",
      description: "Share this code with your friends to join.",
    });
  };

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center flex-col gap-4">
        <h2 className="text-xl text-destructive font-bold">Connection Error</h2>
        <p className="text-muted-foreground">{error}</p>
        <Button onClick={() => setLocation("/")}>Go Home</Button>
      </div>
    );
  }

  if (!isConnected || !room) {
    return (
      <div className="min-h-screen flex items-center justify-center flex-col gap-4">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
        <p className="text-muted-foreground font-mono animate-pulse">Connecting to server...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-background overflow-hidden h-screen">
      {showCelebration && lastPlacement !== null && (
        <ResultCelebration 
          placement={lastPlacement} 
          totalPlayers={room.players.length}
          onComplete={() => setShowCelebration(false)} 
        />
      )}
      {/* Main Game Area */}
      <main className="flex-1 flex flex-col relative overflow-hidden">
        {/* Header */}
        <header className="p-3 md:p-4 flex justify-between items-center border-b border-white/5 bg-black/20 shrink-0">
          <div className="flex items-center gap-2 md:gap-3">
            <h1 className="text-lg md:text-xl font-bold tracking-tight">Room: <span className="font-mono text-primary">{roomCode}</span></h1>
            <Button variant="ghost" size="icon" onClick={handleShare} className="h-8 w-8">
              <Share2 className="w-4 h-4" />
            </Button>
          </div>
          <div className="flex items-center gap-2 md:gap-4">
            {me && (
              <div className="flex items-center gap-1 text-primary font-bold bg-primary/10 px-2 md:px-3 py-1 rounded-full border border-primary/20 scale-90 md:scale-100">
                <span className="text-[10px] uppercase tracking-tighter opacity-70 mr-1">Aura</span>
                {me.aura}
              </div>
            )}
            <Button variant="ghost" size="sm" onClick={() => setLocation("/")} className="text-muted-foreground hover:text-destructive h-8 px-2 md:h-9 md:px-4">
              <LogOut className="w-4 h-4 md:mr-2" /> <span className="hidden md:inline">Leave</span>
            </Button>
          </div>
        </header>

        {/* Content */}
        <div className="flex-1 flex flex-col items-center justify-between p-4 md:p-6 gap-4 overflow-y-auto">
          
          {/* Top Section: Scramble & Preview */}
          <div className="w-full max-w-4xl flex flex-col items-center gap-4">
            <ScrambleDisplay scramble={room.scramble} />
            <CubePreview scramble={room.scramble} className="opacity-80 hover:opacity-100 transition-opacity scale-75 md:scale-100" />
          </div>

          {/* Center: Timer */}
          <div className="flex-1 flex items-center justify-center w-full min-h-[40vh]">
            <Stopwatch 
              status={myStatus}
              onStart={(type: 'inspection' | 'solve') => {
                if (type === 'inspection') actions.startInspection();
                else actions.startSolve();
              }}
              onFinish={actions.finishSolve}
              disabled={myStatus === 'finished'}
            />
          </div>

          {/* Bottom: Information */}
          <div className="w-full max-w-md pb-4 text-center shrink-0">
            {myStatus === 'finished' && me ? (
              <div className="animate-in fade-in slide-in-from-bottom-4 duration-500">
                <p className="text-muted-foreground mb-2 font-mono text-sm">
                  {me.timeMs === -1 ? "DNF" : `Solve Time: ${(me.timeMs! / 1000).toFixed(2)}s`}
                </p>
                <p className="text-xs text-primary animate-pulse">Waiting for others to finish...</p>
              </div>
            ) : (
              <p className="text-muted-foreground animate-pulse text-sm">
                {room.status === 'waiting' ? "Tap Timer or Press Space to Start" : "Inspecting..."}
              </p>
            )}
            
            <p className="text-center text-[10px] text-muted-foreground mt-2 opacity-30">
              Room Status: {room.status.toUpperCase()}
            </p>
          </div>
        </div>
      </main>

      {/* Sidebar - Tabs for Players and Leaderboard */}
      <aside className="w-full md:w-80 border-t md:border-t-0 border-l border-border bg-card/30 h-[30vh] md:h-screen shrink-0 overflow-hidden">
        <Tabs defaultValue="players" className="w-full h-full flex flex-col">
          <TabsList className="w-full grid grid-cols-2 rounded-none bg-black/20 h-10 md:h-12 shrink-0">
            <TabsTrigger value="players" className="rounded-none h-full">Current</TabsTrigger>
            <TabsTrigger value="history" className="rounded-none h-full">Solves</TabsTrigger>
          </TabsList>
          <TabsContent value="players" className="flex-1 overflow-y-auto mt-0 min-h-0">
            <PlayerList players={room.players} currentPlayerUsername={username} />
          </TabsContent>
          <TabsContent value="history" className="flex-1 overflow-y-auto mt-0 p-4 min-h-0">
            <div className="space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-widest text-muted-foreground opacity-50 mb-4">Session Solves</h3>
              {room.players
                .filter(p => p.history && p.history.length > 0)
                .flatMap(p => p.history!.map(solve => ({ ...solve, username: p.username })))
                .sort((a, b) => {
                  if (a.timeMs === -1) return 1;
                  if (b.timeMs === -1) return -1;
                  return a.timeMs - b.timeMs;
                })
                .map((solve, index) => (
                  <div key={`${solve.username}-${solve.timestamp}`} className="flex items-center justify-between p-3 bg-white/5 rounded-lg border border-white/5">
                    <div className="flex items-center gap-3">
                      <span className="text-[10px] font-mono opacity-30 w-4">#{index + 1}</span>
                      <span className={cn("text-sm font-medium", solve.username === username && "text-primary")}>
                        {solve.username}
                      </span>
                    </div>
                    <span className="font-mono text-xs text-primary font-bold">
                      {solve.timeMs === -1 ? "DNF" : `${(solve.timeMs / 1000).toFixed(2)}s`}
                    </span>
                  </div>
                ))}
              {!room.players.some(p => p.history && p.history.length > 0) && (
                <div className="flex flex-col items-center justify-center py-12 opacity-30">
                  <Trophy className="w-8 h-8 mb-2" />
                  <p className="text-xs text-center font-mono uppercase tracking-widest">No solves yet</p>
                </div>
              )}
            </div>
          </TabsContent>
        </Tabs>
      </aside>
    </div>
  );
}
