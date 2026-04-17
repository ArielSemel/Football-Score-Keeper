import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { KeyRound, Eye, EyeOff, Copy, RefreshCw, Share2, MessageCircle } from "lucide-react";

function getAdminToken() {
  return sessionStorage.getItem("admin_auth_token") ?? localStorage.getItem("auth_token");
}

export default function SettingsTab() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [newCode, setNewCode] = useState("");
  const [showCode, setShowCode] = useState(false);

  const { data, isLoading } = useQuery<{ inviteCode: string }>({
    queryKey: ["admin-invite-code"],
    queryFn: async () => {
      const token = getAdminToken();
      const res = await fetch("/api/admin/settings/invite-code", {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error("Failed to load");
      return res.json();
    }
  });

  const updateMutation = useMutation({
    mutationFn: async (inviteCode: string) => {
      const token = getAdminToken();
      const res = await fetch("/api/admin/settings/invite-code", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ inviteCode })
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error ?? "שגיאה");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-invite-code"] });
      setNewCode("");
      toast({ title: "הקוד עודכן", description: "קוד ההצטרפות החדש נשמר בהצלחה" });
    },
    onError: (err: Error) => {
      toast({ title: "שגיאה", description: err.message, variant: "destructive" });
    }
  });

  const handleCopy = () => {
    if (data?.inviteCode) {
      navigator.clipboard.writeText(data.inviteCode);
      toast({ title: "הועתק", description: "קוד ההצטרפות הועתק ללוח" });
    }
  };

  const handleShareWhatsApp = () => {
    if (!data?.inviteCode) return;
    const appUrl = window.location.origin;
    const message = `הוזמנת להשתתף בניחוש כדורגל! 🏆\n\nלכניסה לאפליקציה:\n${appUrl}\n\nקוד ההצטרפות שלך: *${data.inviteCode}*\n\nהירשם עם הקוד הזה ותתחיל לנחש!`;
    const waUrl = `https://wa.me/?text=${encodeURIComponent(message)}`;
    window.open(waUrl, "_blank");
  };

  const handleCopyShareMessage = () => {
    if (!data?.inviteCode) return;
    const appUrl = window.location.origin;
    const message = `הוזמנת להשתתף בניחוש כדורגל! 🏆\n\nלכניסה לאפליקציה:\n${appUrl}\n\nקוד ההצטרפות שלך: ${data.inviteCode}\n\nהירשם עם הקוד הזה ותתחיל לנחש!`;
    navigator.clipboard.writeText(message);
    toast({ title: "הועתק", description: "הודעת ההזמנה הועתקה ללוח" });
  };

  const handleUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCode.trim()) return;
    updateMutation.mutate(newCode.trim());
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="p-2 bg-primary/10 rounded-lg">
              <KeyRound className="w-5 h-5 text-primary" />
            </div>
            <div>
              <CardTitle>קוד הצטרפות</CardTitle>
              <CardDescription>
                רק מי שיודע את הקוד הזה יכול להירשם לאפליקציה. שנה אותו אם רוצה למנוע הרשמות נוספות.
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="bg-muted/50 border rounded-xl p-4 space-y-3">
            <p className="text-xs font-medium text-muted-foreground">קוד הצטרפות נוכחי</p>
            {isLoading ? (
              <div className="h-10 bg-muted animate-pulse rounded-lg" />
            ) : (
              <div className="flex items-center gap-2">
                <div className="flex-1 bg-background border rounded-lg px-3 py-2.5 font-mono text-sm tracking-wider">
                  {showCode ? data?.inviteCode : "•".repeat(data?.inviteCode?.length ?? 8)}
                </div>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => setShowCode(v => !v)}
                  className="shrink-0"
                  title={showCode ? "הסתר" : "הצג"}
                >
                  {showCode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={handleCopy}
                  className="shrink-0"
                  title="העתק"
                >
                  <Copy className="w-4 h-4" />
                </Button>
              </div>
            )}
          </div>

          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Share2 className="w-4 h-4 text-muted-foreground" />
              <p className="text-sm font-medium">שיתוף עם משתתפים</p>
            </div>
            <p className="text-xs text-muted-foreground">
              שלח את קוד ההצטרפות לכל משתתף בנפרד. אפשר לשלוח בוואטסאפ או להעתיק את ההודעה.
            </p>
            <div className="flex gap-2 flex-wrap">
              <Button
                type="button"
                variant="default"
                className="gap-2 bg-green-600 hover:bg-green-700 text-white"
                onClick={handleShareWhatsApp}
                disabled={!data?.inviteCode}
              >
                <MessageCircle className="w-4 h-4" />
                שלח בוואטסאפ
              </Button>
              <Button
                type="button"
                variant="outline"
                className="gap-2"
                onClick={handleCopyShareMessage}
                disabled={!data?.inviteCode}
              >
                <Copy className="w-4 h-4" />
                העתק הודעת הזמנה
              </Button>
            </div>
          </div>

          <form onSubmit={handleUpdate} className="space-y-3">
            <p className="text-sm font-medium">שינוי קוד הצטרפות</p>
            <p className="text-xs text-muted-foreground">
              שינוי הקוד ישפיע רק על הרשמות חדשות. משתמשים קיימים לא יושפעו.
            </p>
            <div className="flex gap-2">
              <Input
                value={newCode}
                onChange={e => setNewCode(e.target.value)}
                placeholder="קוד חדש (לפחות 4 תווים)"
                className="flex-1 font-mono"
                minLength={4}
                dir="ltr"
              />
              <Button
                type="submit"
                disabled={updateMutation.isPending || newCode.trim().length < 4}
                className="gap-2 shrink-0"
              >
                <RefreshCw className={`w-4 h-4 ${updateMutation.isPending ? "animate-spin" : ""}`} />
                {updateMutation.isPending ? "שומר..." : "עדכן קוד"}
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card className="border-amber-200 bg-amber-50/50">
        <CardContent className="pt-4">
          <p className="text-sm text-amber-800 font-medium">💡 טיפ לשימוש</p>
          <p className="text-xs text-amber-700 mt-1">
            שתף את קוד ההצטרפות רק עם המשתתפים שאתה מכיר. אם מישהו לא רצוי נרשם, מחק אותו בלשונית "משתמשים" ושנה את הקוד כאן כדי למנוע הרשמה חוזרת.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
