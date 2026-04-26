import { useState } from "react";
import { 
  useAdminGetUsers, 
  getAdminGetUsersQueryKey,
  useAdminDeleteUser
} from "@workspace/api-client-react";
import { useQueryClient, useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { Trash2, KeyRound, History, ChevronDown, ChevronUp, Pencil } from "lucide-react";

function getAdminToken() {
  return sessionStorage.getItem("admin_auth_token") ?? localStorage.getItem("auth_token");
}

function parseUserAgent(ua: string | null): string {
  if (!ua) return "לא ידוע";
  if (/WhatsApp/i.test(ua)) return "📱 WhatsApp";
  if (/Telegram/i.test(ua)) return "✈️ Telegram";
  if (/TikTok|musical_ly/i.test(ua)) return "🎵 TikTok";
  if (/Instagram/i.test(ua)) return "📸 Instagram";
  if (/FBAN|FBAV|FB_IAB/i.test(ua)) return "📘 Facebook";
  const isIOS = /iPhone|iPad|iPod/i.test(ua);
  const isAndroid = /Android/i.test(ua);
  const isMobile = isIOS || isAndroid;
  const platform = isIOS ? "iPhone" : isAndroid ? "Android" : "מחשב";
  if (/CriOS/i.test(ua)) return `${isMobile ? "📱" : "💻"} Chrome (${platform})`;
  if (/FxiOS/i.test(ua)) return `${isMobile ? "📱" : "💻"} Firefox (${platform})`;
  if (/EdgA|EdgIOS/i.test(ua)) return `${isMobile ? "📱" : "💻"} Edge (${platform})`;
  if (/Chrome/i.test(ua) && !/Chromium/i.test(ua)) return `${isMobile ? "📱" : "💻"} Chrome (${platform})`;
  if (/Safari/i.test(ua) && !/Chrome/i.test(ua)) return `${isMobile ? "📱" : "💻"} Safari (${platform})`;
  if (/Firefox/i.test(ua)) return `${isMobile ? "📱" : "💻"} Firefox (${platform})`;
  if (/Edge/i.test(ua)) return `${isMobile ? "📱" : "💻"} Edge (${platform})`;
  return `${isMobile ? "📱" : "💻"} ${platform}`;
}

function LoginLogs({ userId, username }: { userId: number; username: string }) {
  const token = getAdminToken();
  const { data: logs, isLoading } = useQuery<{ id: number; loginAt: string; userAgent: string | null }[]>({
    queryKey: ["login-logs", userId],
    queryFn: async () => {
      const res = await fetch(`/api/admin/users/${userId}/login-logs`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error("Failed to load");
      return res.json();
    }
  });

  if (isLoading) return <div className="text-xs text-muted-foreground px-4 py-2">טוען לוגים...</div>;
  if (!logs?.length) return <div className="text-xs text-muted-foreground px-4 py-3 text-center">אין לוגים עבור {username}</div>;

  return (
    <div className="border-t bg-muted/20">
      <div className="px-4 py-2 text-xs font-semibold text-muted-foreground border-b">
        היסטוריית התחברויות ({logs.length})
      </div>
      <div className="max-h-48 overflow-y-auto">
        {logs.map(log => {
          const d = new Date(log.loginAt);
          const date = d.toLocaleDateString("he-IL", { day: "numeric", month: "numeric", year: "numeric" });
          const time = d.toLocaleTimeString("he-IL", { hour: "2-digit", minute: "2-digit", second: "2-digit" });
          const device = parseUserAgent(log.userAgent);
          return (
            <div key={log.id} className="flex items-center justify-between px-4 py-1.5 text-xs border-b last:border-0 hover:bg-muted/30 gap-2">
              <span className="text-muted-foreground font-mono shrink-0">{time}</span>
              <span className="text-foreground font-medium shrink-0">{date}</span>
              <span className="text-muted-foreground truncate text-left" dir="ltr">{device}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function UsersTab() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [resetDialog, setResetDialog] = useState<{ open: boolean; userId: number; username: string }>({
    open: false, userId: 0, username: ""
  });
  const [newPassword, setNewPassword] = useState("");
  const [isResetting, setIsResetting] = useState(false);
  const [expandedLogs, setExpandedLogs] = useState<Set<number>>(new Set());

  const [renameDialog, setRenameDialog] = useState<{ open: boolean; userId: number; username: string }>({
    open: false, userId: 0, username: ""
  });
  const [newUsername, setNewUsername] = useState("");
  const [isRenaming, setIsRenaming] = useState(false);

  const { data: users, isLoading } = useAdminGetUsers({
    query: { queryKey: getAdminGetUsersQueryKey() }
  });

  const deleteMutation = useAdminDeleteUser();

  const handleDelete = (userId: number, username: string) => {
    if (!window.confirm(`האם אתה בטוח שברצונך למחוק את המשתמש ${username}? כל הניחושים שלו יימחקו גם כן.`)) return;
    deleteMutation.mutate({ userId }, {
      onSuccess: () => {
        toast({ title: "משתמש נמחק", description: "המשתמש נמחק בהצלחה" });
        queryClient.invalidateQueries({ queryKey: getAdminGetUsersQueryKey() });
      },
      onError: () => {
        toast({ title: "שגיאה", description: "לא ניתן למחוק משתמש", variant: "destructive" });
      }
    });
  };

  const openResetDialog = (userId: number, username: string) => {
    setResetDialog({ open: true, userId, username });
    setNewPassword("");
  };

  const handleResetPassword = async () => {
    if (!newPassword || newPassword.length < 4) {
      toast({ title: "שגיאה", description: "הסיסמה חייבת להכיל לפחות 4 תווים", variant: "destructive" });
      return;
    }
    setIsResetting(true);
    try {
      const token = getAdminToken();
      const res = await fetch(`/api/admin/users/${resetDialog.userId}/password`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", "Authorization": `Bearer ${token}` },
        body: JSON.stringify({ newPassword })
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "שגיאה");
      }
      toast({ title: "סיסמה אופסה", description: `הסיסמה של ${resetDialog.username} שונתה בהצלחה` });
      setResetDialog({ open: false, userId: 0, username: "" });
      setNewPassword("");
    } catch (e: any) {
      toast({ title: "שגיאה", description: e.message || "לא ניתן לאפס סיסמה", variant: "destructive" });
    } finally {
      setIsResetting(false);
    }
  };

  const openRenameDialog = (userId: number, username: string) => {
    setRenameDialog({ open: true, userId, username });
    setNewUsername(username);
  };

  const handleRenameUser = async () => {
    if (!newUsername || newUsername.trim().length < 2) {
      toast({ title: "שגיאה", description: "שם משתמש חייב להכיל לפחות 2 תווים", variant: "destructive" });
      return;
    }
    setIsRenaming(true);
    try {
      const token = getAdminToken();
      const res = await fetch(`/api/admin/users/${renameDialog.userId}/username`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", "Authorization": `Bearer ${token}` },
        body: JSON.stringify({ newUsername: newUsername.trim() })
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error || "שגיאה");
      }
      toast({ title: "שם עודכן", description: `שם המשתמש עודכן בהצלחה` });
      queryClient.invalidateQueries({ queryKey: getAdminGetUsersQueryKey() });
      setRenameDialog({ open: false, userId: 0, username: "" });
      setNewUsername("");
    } catch (e: any) {
      toast({ title: "שגיאה", description: e.message || "לא ניתן לשנות שם", variant: "destructive" });
    } finally {
      setIsRenaming(false);
    }
  };

  const toggleLogs = (userId: number) => {
    setExpandedLogs(prev => {
      const next = new Set(prev);
      if (next.has(userId)) next.delete(userId);
      else next.add(userId);
      return next;
    });
  };

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>ניהול משתמשים</CardTitle>
          <CardDescription>סה"כ {users?.length || 0} משתמשים רשומים במערכת</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center p-4">טוען משתמשים...</div>
          ) : !users?.length ? (
            <div className="text-center p-4 text-muted-foreground border border-dashed rounded-lg">אין משתמשים במערכת</div>
          ) : (
            <div className="rounded-md border overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-right w-[60px]">ID</TableHead>
                    <TableHead className="text-right">שם משתמש</TableHead>
                    <TableHead className="text-right">נקודות</TableHead>
                    <TableHead className="text-right w-[190px]">פעולות</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {users.map(user => (
                    <>
                      <TableRow key={user.id}>
                        <TableCell className="font-mono text-muted-foreground text-sm">{user.id}</TableCell>
                        <TableCell className="font-medium">{user.username}</TableCell>
                        <TableCell className="font-bold text-primary">{user.totalPoints}</TableCell>
                        <TableCell>
                          <div className="flex gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => toggleLogs(user.id)}
                              className="h-8 px-2 text-muted-foreground hover:text-foreground"
                              title="לוג התחברויות"
                            >
                              <History className="w-4 h-4" />
                              {expandedLogs.has(user.id) ? <ChevronUp className="w-3 h-3 mr-0.5" /> : <ChevronDown className="w-3 h-3 mr-0.5" />}
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => openRenameDialog(user.id, user.username)}
                              className="h-8 px-2 text-muted-foreground hover:text-foreground"
                              title="שינוי שם משתמש"
                            >
                              <Pencil className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => openResetDialog(user.id, user.username)}
                              className="h-8 px-2 text-muted-foreground hover:text-foreground"
                              title="איפוס סיסמה"
                            >
                              <KeyRound className="w-4 h-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDelete(user.id, user.username)}
                              disabled={deleteMutation.isPending}
                              className="text-destructive hover:bg-destructive/10 hover:text-destructive h-8 px-2"
                              title="מחק משתמש"
                            >
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                      {expandedLogs.has(user.id) && (
                        <TableRow key={`logs-${user.id}`}>
                          <TableCell colSpan={4} className="p-0">
                            <LoginLogs userId={user.id} username={user.username} />
                          </TableCell>
                        </TableRow>
                      )}
                    </>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      <Dialog open={resetDialog.open} onOpenChange={(o) => setResetDialog(d => ({ ...d, open: o }))}>
        <DialogContent dir="rtl">
          <DialogHeader>
            <DialogTitle>איפוס סיסמה — {resetDialog.username}</DialogTitle>
            <DialogDescription>הכנס סיסמה חדשה עבור המשתמש. הסיסמה חייבת להכיל לפחות 4 תווים.</DialogDescription>
          </DialogHeader>
          <Input
            type="password"
            placeholder="סיסמה חדשה"
            value={newPassword}
            onChange={e => setNewPassword(e.target.value)}
            onKeyDown={e => e.key === "Enter" && handleResetPassword()}
            autoFocus
          />
          <DialogFooter className="gap-2 flex-row-reverse sm:flex-row-reverse">
            <Button onClick={handleResetPassword} disabled={isResetting || !newPassword}>
              {isResetting ? "מאפס..." : "אפס סיסמה"}
            </Button>
            <Button variant="outline" onClick={() => setResetDialog(d => ({ ...d, open: false }))}>
              ביטול
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={renameDialog.open} onOpenChange={(o) => setRenameDialog(d => ({ ...d, open: o }))}>
        <DialogContent dir="rtl">
          <DialogHeader>
            <DialogTitle>שינוי שם משתמש — {renameDialog.username}</DialogTitle>
            <DialogDescription>הכנס שם חדש עבור המשתמש. חייב להכיל לפחות 2 תווים.</DialogDescription>
          </DialogHeader>
          <Input
            type="text"
            placeholder="שם משתמש חדש"
            value={newUsername}
            onChange={e => setNewUsername(e.target.value)}
            onKeyDown={e => e.key === "Enter" && handleRenameUser()}
            autoFocus
          />
          <DialogFooter className="gap-2 flex-row-reverse sm:flex-row-reverse">
            <Button onClick={handleRenameUser} disabled={isRenaming || !newUsername.trim()}>
              {isRenaming ? "מעדכן..." : "עדכן שם"}
            </Button>
            <Button variant="outline" onClick={() => setRenameDialog(d => ({ ...d, open: false }))}>
              ביטול
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
