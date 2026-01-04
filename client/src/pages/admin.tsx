import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Loader2, Activity, Users, Globe } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

export default function AdminPanel() {
  const [key, setKey] = useState("");
  const [authorized, setAuthorized] = useState(false);

  const { data, isLoading, error } = useQuery({
    queryKey: [`/api/analytics`, { key }],
    queryFn: async () => {
      const res = await fetch(`/api/analytics?key=${key}`);
      if (!res.ok) throw new Error("Unauthorized");
      return res.json();
    },
    enabled: authorized,
  });

  if (!authorized) {
    return (
      <div className="min-h-screen bg-black flex items-center justify-center p-4">
        <Card className="w-full max-w-md bg-zinc-950 border-white/10 text-white">
          <CardHeader>
            <CardTitle className="text-2xl font-black italic tracking-tighter text-cyan-400">ADMIN LOGIN</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Input 
              type="password" 
              placeholder="Admin Key" 
              value={key} 
              onChange={(e) => setKey(e.target.value)}
              className="bg-white/5 border-white/10"
            />
            <Button 
              className="w-full font-bold uppercase tracking-widest"
              onClick={() => setAuthorized(true)}
            >
              Access Dashboard
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-white p-4 md:p-8">
      <div className="max-w-6xl mx-auto space-y-8">
        <header className="flex justify-between items-center">
          <h1 className="text-3xl font-black italic tracking-tighter text-cyan-400">ANALYTICS DASHBOARD</h1>
          <Button variant="outline" onClick={() => setAuthorized(false)}>Logout</Button>
        </header>

        {isLoading ? (
          <div className="flex justify-center py-20"><Loader2 className="animate-spin" /></div>
        ) : error ? (
          <div className="text-red-500 text-center py-10">
            <p>Error: Unauthorized key or server error.</p>
            <Button variant="ghost" onClick={() => setAuthorized(false)}>Try again</Button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Card className="bg-zinc-950 border-white/10 text-white">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Page Loads</CardTitle>
                  <Activity className="h-4 w-4 text-cyan-400" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{data.stats.reduce((acc: number, s: any) => acc + parseInt(s.count), 0)}</div>
                </CardContent>
              </Card>
              <Card className="bg-zinc-950 border-white/10 text-white">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Unique IP Addresses</CardTitle>
                  <Users className="h-4 w-4 text-cyan-400" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{new Set(data.recent.map((r: any) => r.ip)).size}</div>
                </CardContent>
              </Card>
              <Card className="bg-zinc-950 border-white/10 text-white">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Main Entry Point</CardTitle>
                  <Globe className="h-4 w-4 text-cyan-400" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{data.stats.sort((a: any, b: any) => b.count - a.count)[0]?.path || "/"}</div>
                </CardContent>
              </Card>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <Card className="bg-zinc-950 border-white/10 text-white">
                <CardHeader><CardTitle>Page Stats</CardTitle></CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow className="border-white/5 hover:bg-transparent">
                        <TableHead>Path</TableHead>
                        <TableHead className="text-right">Visits</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {data.stats.map((stat: any) => (
                        <TableRow key={stat.path} className="border-white/5 hover:bg-white/5">
                          <TableCell className="font-mono">{stat.path}</TableCell>
                          <TableCell className="text-right font-bold">{stat.count}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
              </Card>

              <Card className="bg-zinc-950 border-white/10 text-white">
                <CardHeader><CardTitle>Recent Activity</CardTitle></CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    {data.recent.map((entry: any) => (
                      <div key={entry.id} className="flex justify-between items-center text-sm border-b border-white/5 pb-2">
                        <div>
                          <span className="font-mono text-cyan-400">{entry.path}</span>
                          <span className="ml-2 text-zinc-500 text-xs">{entry.ip}</span>
                        </div>
                        <div className="text-zinc-500 text-xs">
                          {new Date(entry.timestamp * 1000).toLocaleTimeString()}
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
