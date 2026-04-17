import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { KeyRound, Plus, Trash2, Copy, Eye, EyeOff, ToggleLeft, ToggleRight, MessageCircle, Share2 } from "lucide-react";

function getAdminToken() {
  return sessionStorage.getItem("admin_auth_token") ?? localStorage.getItem("auth_token");
}

interface InviteCode {
  id: number;
  code: string;
  label: string;
  isActive: boolean;
  createdAt: string;
}

export default function SettingsTab() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [newCode, setNewCode] = useState("");
  const [newLabel, setNewLabel] = useState("");
  const [visibleCodes, setVisibleCodes] = useState<Set<number>>(new Set());

  const { data: codes = [], isLoading } = useQuery<InviteCode[]>({
    queryKey: ["admin-invite-codes"],
    queryFn: async () => {
      const token = getAdminToken();
      const res = await fetch("/api/admin/settings/invite-codes", {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error("Failed to load");
      return res.json();
    }
  });

  const createMutation = useMutation({
    mutationFn: async ({ code, label }: { code: string; label: string }) => {
      const token = getAdminToken();
      const res = await fetch("/api/admin/settings/invite-codes", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ code, label })
      });
      if (!res.ok) {
        const err = await res.json();
        throw new Error(err.error ?? "שגיאה");
      }
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-invite-codes"] });
      setNewCode("");
      setNewLabel("");
      toast({ title: "הקוד נוצר", description: "קוד הצטרפות חדש נוסף בהצלחה" });
    },
    onError: (err: Error) => {
      toast({ title: "שגיאה", description: err.message, variant: "destructive" });
    }
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => {
      const token = getAdminToken();
      const res = await fetch(`/api/admin/settings/invite-codes/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` }
      });
      if (!res.ok) throw new Error("שגיאה במחיקה");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-invite-codes"] });
      toast({ title: "הקוד נמחק" });
    },
    onError: (err: Error) => {
      toast({ title: "שגיאה", description: err.message, variant: "destructive" });
    }
  });

  const toggleMutation = useMutation({
    mutationFn: async ({ id, isActive }: { id: number; isActive: boolean }) => {
      const token = getAdminToken();
      const res = await fetch(`/api/admin/settings/invite-codes/${id}`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ isActive })
      });
      if (!res.ok) throw new Error("שגיאה");
      return res.json();
    },
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: ["admin-invite-codes"] });
      toast({
        title: variables.isActive ? "הקוד הופעל" : "הקוד בוטל",
        description: variables.isActive ? "הקוד פעיל עכשיו" : "הקוד לא יאפשר הרשמות חדשות"
      });
    },
    onError: (err: Error) => {
      toast({ title: "שגיאה", description: err.message, variant: "destructive" });
    }
  });

  const toggleVisible = (id: number) => {
    setVisibleCodes(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleCopy = (code: string) => {
    navigator.clipboard.writeText(code);
    toast({ title: "הועתק", description: "קוד ההצטרפות הועתק ללוח" });
  };

  const handleShareWhatsApp = (code: string, label: string) => {
    const appUrl = window.location.origin;
    const message = `הוזמנת להשתתף בניחוש כדורגל! 🏆\n\nלכניסה לאפליקציה:\n${appUrl}\n\nקוד ההצטרפות שלך: *${code}*\n\nהירשם עם הקוד הזה ותתחיל לנחש!`;
    const waUrl = `https://wa.me/?text=${encodeURIComponent(message)}`;
    window.open(waUrl, "_blank");
  };

  const handleCopyShareMessage = (code: string) => {
    const appUrl = window.location.origin;
    const message = `הוזמנת להשתתף בניחוש כדורגל! 🏆\n\nלכניסה לאפליקציה:\n${appUrl}\n\nקוד ההצטרפות שלך: ${code}\n\nהירשם עם הקוד הזה ותתחיל לנחש!`;
    navigator.clipboard.writeText(message);
    toast({ title: "הועתק", description: "הודעת ההזמנה הועתקה ללוח" });
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCode.trim() || !newLabel.trim()) return;
    createMutation.mutate({ code: newCode.trim(), label: newLabel.trim() });
  };

  const activeCodes = codes.filter(c => c.isActive);
  const inactiveCodes = codes.filter(c => !c.isActive);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="p-2 bg-primary/10 rounded-lg">
              <KeyRound className="w-5 h-5 text-primary" />
            </div>
            <div>
              <CardTitle>קודי הצטרפות</CardTitle>
              <CardDescription>
                ניתן ליצור מספר קודים שונים לקבוצות שונות (עבודה, משפחה, חברים). כל קוד ניתן לביטול בנפרד.
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          <form onSubmit={handleCreate} className="space-y-3">
            <p className="text-sm font-medium">יצירת קוד חדש</p>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <Input
                value={newLabel}
                onChange={e => setNewLabel(e.target.value)}
                placeholder="שם / תיאור (למשל: חברים, עבודה)"
                className="flex-1"
                dir="rtl"
              />
              <Input
                value={newCode}
                onChange={e => setNewCode(e.target.value)}
                placeholder="קוד (לפחות 4 תווים)"
                className="flex-1 font-mono"
                minLength={4}
                dir="ltr"
              />
            </div>
            <Button
              type="submit"
              disabled={createMutation.isPending || newCode.trim().length < 4 || newLabel.trim().length < 1}
              className="gap-2"
            >
              <Plus className="w-4 h-4" />
              {createMutation.isPending ? "יוצר..." : "צור קוד"}
            </Button>
          </form>

          {isLoading ? (
            <div className="space-y-2">
              {[1, 2].map(i => (
                <div key={i} className="h-16 bg-muted animate-pulse rounded-xl" />
              ))}
            </div>
          ) : codes.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground text-sm">
              אין קודי הצטרפות. צור קוד חדש למעלה.
            </div>
          ) : (
            <div className="space-y-4">
              {activeCodes.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">קודים פעילים ({activeCodes.length})</p>
                  {activeCodes.map(c => (
                    <CodeRow
                      key={c.id}
                      item={c}
                      isVisible={visibleCodes.has(c.id)}
                      onToggleVisible={() => toggleVisible(c.id)}
                      onCopy={() => handleCopy(c.code)}
                      onShareWhatsApp={() => handleShareWhatsApp(c.code, c.label)}
                      onCopyShareMessage={() => handleCopyShareMessage(c.code)}
                      onDelete={() => deleteMutation.mutate(c.id)}
                      onToggleActive={() => toggleMutation.mutate({ id: c.id, isActive: false })}
                      isDeleting={deleteMutation.isPending}
                      isToggling={toggleMutation.isPending}
                    />
                  ))}
                </div>
              )}
              {inactiveCodes.length > 0 && (
                <div className="space-y-2">
                  <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">קודים מבוטלים ({inactiveCodes.length})</p>
                  {inactiveCodes.map(c => (
                    <CodeRow
                      key={c.id}
                      item={c}
                      isVisible={visibleCodes.has(c.id)}
                      onToggleVisible={() => toggleVisible(c.id)}
                      onCopy={() => handleCopy(c.code)}
                      onShareWhatsApp={() => handleShareWhatsApp(c.code, c.label)}
                      onCopyShareMessage={() => handleCopyShareMessage(c.code)}
                      onDelete={() => deleteMutation.mutate(c.id)}
                      onToggleActive={() => toggleMutation.mutate({ id: c.id, isActive: true })}
                      isDeleting={deleteMutation.isPending}
                      isToggling={toggleMutation.isPending}
                    />
                  ))}
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="border-amber-200 bg-amber-50/50">
        <CardContent className="pt-4">
          <p className="text-sm text-amber-800 font-medium">💡 טיפ לשימוש</p>
          <p className="text-xs text-amber-700 mt-1">
            צור קוד נפרד לכל קבוצה (חברים, עבודה, משפחה) כדי לעקוב מי הצטרף מאיפה. אם רוצים למנוע הרשמות מקבוצה מסוימת, בטל רק את הקוד שלה. לשיתוף מהיר – לחץ על כפתור הוואטסאפ ליד הקוד.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

interface CodeRowProps {
  item: InviteCode;
  isVisible: boolean;
  onToggleVisible: () => void;
  onCopy: () => void;
  onShareWhatsApp: () => void;
  onCopyShareMessage: () => void;
  onDelete: () => void;
  onToggleActive: () => void;
  isDeleting: boolean;
  isToggling: boolean;
}

function CodeRow({ item, isVisible, onToggleVisible, onCopy, onShareWhatsApp, onCopyShareMessage, onDelete, onToggleActive, isDeleting, isToggling }: CodeRowProps) {
  return (
    <div className={`border rounded-xl p-3 space-y-2 ${item.isActive ? "bg-background" : "bg-muted/30 opacity-70"}`}>
      <div className="flex items-center gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium truncate">{item.label}</span>
            <Badge variant={item.isActive ? "default" : "secondary"} className="text-xs shrink-0">
              {item.isActive ? "פעיל" : "מבוטל"}
            </Badge>
          </div>
          <div className="font-mono text-xs text-muted-foreground mt-0.5" dir="ltr">
            {isVisible ? item.code : "•".repeat(item.code.length)}
          </div>
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={onToggleVisible} title={isVisible ? "הסתר" : "הצג"}>
            {isVisible ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
          </Button>
          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={onCopy} title="העתק קוד">
            <Copy className="w-3.5 h-3.5" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className={`h-8 w-8 ${item.isActive ? "text-amber-600 hover:text-amber-700" : "text-green-600 hover:text-green-700"}`}
            onClick={onToggleActive}
            disabled={isToggling}
            title={item.isActive ? "בטל קוד" : "הפעל קוד"}
          >
            {item.isActive ? <ToggleRight className="w-4 h-4" /> : <ToggleLeft className="w-4 h-4" />}
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-destructive hover:text-destructive"
            onClick={onDelete}
            disabled={isDeleting}
            title="מחק"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </Button>
        </div>
      </div>
      {item.isActive && (
        <div className="flex gap-2 flex-wrap pt-1 border-t">
          <Button
            type="button"
            variant="default"
            size="sm"
            className="gap-1.5 bg-green-600 hover:bg-green-700 text-white text-xs h-7"
            onClick={onShareWhatsApp}
          >
            <MessageCircle className="w-3.5 h-3.5" />
            שלח בוואטסאפ
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="gap-1.5 text-xs h-7"
            onClick={onCopyShareMessage}
          >
            <Share2 className="w-3.5 h-3.5" />
            העתק הודעת הזמנה
          </Button>
        </div>
      )}
    </div>
  );
}
