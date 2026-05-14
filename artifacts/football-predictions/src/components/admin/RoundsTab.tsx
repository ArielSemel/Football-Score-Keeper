import { useState } from "react";
import { 
  useAdminGetRounds, 
  getAdminGetRoundsQueryKey, 
  useAdminCreateRound,
  useAdminUpdateRound,
  useAdminDeleteRound
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { CheckCircle2, Circle, Trash2 } from "lucide-react";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";

export default function RoundsTab() {
  const [newRoundNum, setNewRoundNum] = useState("");
  const [newRoundGolden, setNewRoundGolden] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const { data: rounds, isLoading } = useAdminGetRounds({
    query: { queryKey: getAdminGetRoundsQueryKey(), refetchInterval: 15000 }
  });

  const createMutation = useAdminCreateRound();
  const updateMutation = useAdminUpdateRound();
  const deleteMutation = useAdminDeleteRound();

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseInt(newRoundNum);
    if (isNaN(num)) return;
    
    createMutation.mutate({ data: { number: num, isGolden: newRoundGolden } }, {
      onSuccess: () => {
        toast({ title: "מחזור נוצר", description: `מחזור ${num} נוצר בהצלחה${newRoundGolden ? " (מחזור זהב!)" : ""}` });
        setNewRoundNum("");
        setNewRoundGolden(false);
        queryClient.invalidateQueries({ queryKey: getAdminGetRoundsQueryKey() });
      },
      onError: () => {
        toast({ title: "שגיאה", description: "לא ניתן ליצור מחזור", variant: "destructive" });
      }
    });
  };

  const handleSetStatus = (roundId: number, status: "OPEN" | "LOCKED" | "FINISHED") => {
    updateMutation.mutate({ roundId, data: { status } }, {
      onSuccess: () => {
        toast({ title: "עודכן סטטוס", description: "סטטוס מחזור עודכן בהצלחה" });
        queryClient.invalidateQueries({ queryKey: getAdminGetRoundsQueryKey() });
      },
      onError: () => {
        toast({ title: "שגיאה", description: "לא ניתן לעדכן סטטוס", variant: "destructive" });
      }
    });
  };

  const handleSetCurrent = (roundId: number) => {
    updateMutation.mutate({ roundId, data: { isCurrent: true } }, {
      onSuccess: () => {
        toast({ title: "מחזור נוכחי הוגדר", description: "המחזור הנוכחי עודכן בהצלחה" });
        queryClient.invalidateQueries({ queryKey: getAdminGetRoundsQueryKey() });
      },
      onError: () => {
        toast({ title: "שגיאה", description: "לא ניתן להגדיר מחזור נוכחי", variant: "destructive" });
      }
    });
  };

  const handleDelete = (roundId: number) => {
    if (!window.confirm("האם אתה בטוח שברצונך למחוק מחזור זה? כל המשחקים והניחושים שלו יימחקו!")) return;
    
    deleteMutation.mutate({ roundId }, {
      onSuccess: () => {
        toast({ title: "מחזור נמחק", description: "המחזור נמחק בהצלחה" });
        queryClient.invalidateQueries({ queryKey: getAdminGetRoundsQueryKey() });
      },
      onError: () => {
        toast({ title: "שגיאה", description: "לא ניתן למחוק מחזור", variant: "destructive" });
      }
    });
  };

  const getStatusBadge = (status: string) => {
    if (status === "OPEN") return <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">פתוח</Badge>;
    if (status === "LOCKED") return <Badge variant="outline" className="bg-amber-50 text-amber-700 border-amber-200">נעול</Badge>;
    return <Badge variant="outline" className="bg-slate-50 text-slate-700 border-slate-200">הסתיים</Badge>;
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>יצירת מחזור חדש</CardTitle>
          <CardDescription>הזן מספר מחזור ליצירה</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreate} className="flex flex-col gap-4">
            <div className="flex gap-4 items-center">
              <Input 
                type="number" 
                placeholder="מספר מחזור" 
                value={newRoundNum} 
                onChange={(e) => setNewRoundNum(e.target.value)}
                className="max-w-[200px]"
                min={1}
              />
              <Button type="submit" disabled={!newRoundNum || createMutation.isPending}>
                {createMutation.isPending ? "יוצר..." : "צור מחזור"}
              </Button>
            </div>
            <div className="flex items-center gap-2">
              <Checkbox
                id="golden-round"
                checked={newRoundGolden}
                onCheckedChange={(v) => setNewRoundGolden(!!v)}
              />
              <Label htmlFor="golden-round" className="cursor-pointer flex items-center gap-2 font-medium">
                <span style={{ color: "#c28500" }}>✨ מחזור זהב</span>
                <span className="text-xs text-muted-foreground font-normal">(ניקוד כפול: 6 על מדויק, 2 על כיוון)</span>
              </Label>
            </div>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>רשימת מחזורים</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center p-4">טוען מחזורים...</div>
          ) : !rounds?.length ? (
            <div className="text-center p-4 text-muted-foreground border border-dashed rounded-lg">אין מחזורים במערכת</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-right">מחזור</TableHead>
                  <TableHead className="text-right">נוכחי</TableHead>
                  <TableHead className="text-right">סטטוס</TableHead>
                  <TableHead className="text-right">מחיקה</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rounds.map(round => (
                  <TableRow key={round.id}>
                    <TableCell className="font-bold text-lg">
                      <span>מחזור {round.number}</span>
                      {round.isGolden && (
                        <span className="mr-2 text-xs font-semibold px-2 py-0.5 rounded-full" style={{ background: "#fef3c7", color: "#92400e", border: "1px solid #d97706" }}>
                          ✨ מחזור זהב
                        </span>
                      )}
                    </TableCell>
                    <TableCell>
                      {round.isCurrent ? (
                        <div className="flex items-center gap-1 text-primary font-bold">
                          <CheckCircle2 className="w-4 h-4" /> מחזור נוכחי
                        </div>
                      ) : (
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          onClick={() => handleSetCurrent(round.id)} 
                          disabled={updateMutation.isPending}
                          className="h-8 text-xs text-muted-foreground"
                        >
                          <Circle className="w-4 h-4 ml-1" /> הגדר כנוכחי
                        </Button>
                      )}
                    </TableCell>
                    <TableCell>
                      <Select 
                        value={round.status} 
                        onValueChange={(val: "OPEN" | "LOCKED" | "FINISHED") => handleSetStatus(round.id, val)}
                        disabled={updateMutation.isPending}
                      >
                        <SelectTrigger className="w-[130px] h-8 text-xs">
                          <SelectValue>{getStatusBadge(round.status)}</SelectValue>
                        </SelectTrigger>
                        <SelectContent dir="rtl">
                          <SelectItem value="OPEN">פתוח לניחושים</SelectItem>
                          <SelectItem value="LOCKED">נעול</SelectItem>
                          <SelectItem value="FINISHED">הסתיים</SelectItem>
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell>
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        onClick={() => handleDelete(round.id)} 
                        disabled={deleteMutation.isPending}
                        className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
