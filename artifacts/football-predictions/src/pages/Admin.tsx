import { useState } from "react";
import { useAuth } from "@/lib/auth";
import { useAdminLogin } from "@workspace/api-client-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Shield, LayoutDashboard, DatabaseBackup, Users, History, Trophy } from "lucide-react";
import RoundsTab from "@/components/admin/RoundsTab";
import MatchesTab from "@/components/admin/MatchesTab";
import ResultsTab from "@/components/admin/ResultsTab";
import UsersTab from "@/components/admin/UsersTab";
import ResetTab from "@/components/admin/ResetTab";

export default function Admin() {
  const { user, login } = useAuth();
  const [password, setPassword] = useState("");
  const adminLoginMutation = useAdminLogin();

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    adminLoginMutation.mutate({ data: { password } }, {
      onSuccess: (res) => {
        login(res.token, { id: res.userId, username: res.username, isAdmin: res.isAdmin });
      }
    });
  };

  if (!user?.isAdmin) {
    return (
      <div className="flex justify-center items-center min-h-[60vh]">
        <Card className="w-full max-w-md border-primary/20 shadow-lg">
          <CardHeader className="text-center pb-4">
            <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
              <Shield className="w-8 h-8 text-primary" />
            </div>
            <CardTitle className="text-2xl">כניסת הנהלה</CardTitle>
            <CardDescription>הזן סיסמת מנהל כדי להמשיך</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleLogin} className="space-y-4">
              <Input 
                type="password" 
                placeholder="סיסמת מנהל" 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="text-center text-lg tracking-widest"
                autoFocus
              />
              <Button type="submit" className="w-full" size="lg" disabled={adminLoginMutation.isPending || !password}>
                {adminLoginMutation.isPending ? "מאמת..." : "היכנס"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-20 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex items-center gap-3 border-b pb-4">
        <div className="p-2 bg-primary text-primary-foreground rounded-lg">
          <LayoutDashboard className="w-6 h-6" />
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">פאנל ניהול</h1>
          <p className="text-sm text-muted-foreground">ניהול מחזורים, משחקים ומשתמשים</p>
        </div>
      </div>

      <Tabs defaultValue="rounds" className="w-full" dir="rtl">
        <TabsList className="grid w-full grid-cols-5 h-auto p-1 bg-muted/50 mb-6">
          <TabsTrigger value="rounds" className="py-2.5 text-xs sm:text-sm font-medium data-[state=active]:bg-background data-[state=active]:shadow-sm">
            <History className="w-4 h-4 ml-1.5 hidden sm:inline-block" /> מחזורים
          </TabsTrigger>
          <TabsTrigger value="matches" className="py-2.5 text-xs sm:text-sm font-medium data-[state=active]:bg-background data-[state=active]:shadow-sm">
            <Trophy className="w-4 h-4 ml-1.5 hidden sm:inline-block" /> משחקים
          </TabsTrigger>
          <TabsTrigger value="results" className="py-2.5 text-xs sm:text-sm font-medium data-[state=active]:bg-background data-[state=active]:shadow-sm">
            <Trophy className="w-4 h-4 ml-1.5 hidden sm:inline-block" /> תוצאות
          </TabsTrigger>
          <TabsTrigger value="users" className="py-2.5 text-xs sm:text-sm font-medium data-[state=active]:bg-background data-[state=active]:shadow-sm">
            <Users className="w-4 h-4 ml-1.5 hidden sm:inline-block" /> משתמשים
          </TabsTrigger>
          <TabsTrigger value="reset" className="py-2.5 text-xs sm:text-sm font-medium data-[state=active]:bg-background data-[state=active]:shadow-sm text-destructive data-[state=active]:text-destructive">
            <DatabaseBackup className="w-4 h-4 ml-1.5 hidden sm:inline-block" /> איפוס
          </TabsTrigger>
        </TabsList>
        
        <TabsContent value="rounds" className="mt-0 focus-visible:outline-none focus-visible:ring-0">
          <RoundsTab />
        </TabsContent>
        <TabsContent value="matches" className="mt-0 focus-visible:outline-none focus-visible:ring-0">
          <MatchesTab />
        </TabsContent>
        <TabsContent value="results" className="mt-0 focus-visible:outline-none focus-visible:ring-0">
          <ResultsTab />
        </TabsContent>
        <TabsContent value="users" className="mt-0 focus-visible:outline-none focus-visible:ring-0">
          <UsersTab />
        </TabsContent>
        <TabsContent value="reset" className="mt-0 focus-visible:outline-none focus-visible:ring-0">
          <ResetTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}
