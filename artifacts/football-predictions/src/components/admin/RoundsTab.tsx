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

export default function RoundsTab() {
  const [newRoundNum, setNewRoundNum] = useState("");
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const { data: rounds, isLoading } = useAdminGetRounds({
    query: { queryKey: getAdminGetRoundsQueryKey() }
  });

  const createMutation = useAdminCreateRound();
  const updateMutation = useAdminUpdateRound();
  const deleteMutation = useAdminDeleteRound();

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseInt(newRoundNum);
    if (isNaN(num)) return;
    
    createMutation.mutate({ data: { number: num } }, {
      onSuccess: () => {
        toast({ title: "מחזור נוצר", description: `מחזור ${num} נוצר בהצלחה` });
        setNewRoundNum("");
        queryClient.invalidateQueries({ queryKey: getAdminGetRoundsQueryKey() });
      }
    });
  };

  const handleSetStatus = (id: number, status: "OPEN" | "LOCKED" | "FINISHED") => {
    updateMutation.mutate({ id, data: { status } }, {
      onSuccess: () => {
        toast({ title: "עודכן סטטוס", description: "סטטוס מחזור עודכן בהצלחה" });
        queryClient.invalidateQueries({ queryKey: getAdminGetRoundsQueryKey() });
      }
    });
  };

  const handleSetCurrent = (id: number) => {
    updateMutation.mutate({ id, data: { isCurrent: true } }, {
      onSuccess: () => {
        toast({ title: "מחזור נוכחי הוגדר", description: "המחזור הנוכחי עודכן בהצלחה" });
        queryClient.invalidateQueries({ queryKey: getAdminGetRoundsQueryKey() });
      }
    });
  };

  const handleDelete = (id: number) => {
    if (!window.confirm("האם אתה בטוח שברצונך למחוק מחזור זה? כל המשחקים והניחושים שלו יימחקו!")) return;
    
    deleteMutation.mutate({ id }, {
      onSuccess: () => {
        toast({ title: "מחזור נמחק", description: "המחזור נמחק בהצלחה" });
        queryClient.invalidateQueries({ queryKey: getAdminGetRoundsQueryKey() });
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
          <form onSubmit={handleCreate} className="flex gap-4">
            <Input 
              type="number" 
              placeholder="מספר מחזור" 
              value={newRoundNum} 
              onChange={(e) => setNewRoundNum(e.target.value)}
              className="max-w-[200px]"
            />
            <Button type="submit" disabled={!newRoundNum || createMutation.isPending}>
              {createMutation.isPending ? "יוצר..." : "צור מחזור"}
            </Button>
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
                  <TableHead className="text-right">פעולות</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rounds.map(round => (
                  <TableRow key={round.id}>
                    <TableCell className="font-bold text-lg">{round.number}</TableCell>
                    <TableCell>
                      {round.isCurrent ? (
                        <div className="flex items-center gap-1 text-primary font-bold">
                          <CheckCircle2 className="w-4 h-4" /> מחזור נוכחי
                        </div>
                      ) : (
                        <Button variant="ghost" size="sm" onClick={() => handleSetCurrent(round.id)} className="h-8 text-xs text-muted-foreground">
                          <Circle className="w-4 h-4 ml-1" /> הגדר כנוכחי
                        </Button>
                      )}
                    </TableCell>
                    <TableCell>
                      <Select 
                        value={round.status} 
                        onValueChange={(val: any) => handleSetStatus(round.id, val)}
                      >
                        <SelectTrigger className="w-[120px] h-8 text-xs border-0 bg-transparent p-0 flex focus:ring-0">
                          {getStatusBadge(round.status)}
                        </SelectTrigger>
                        <SelectContent dir="rtl">
                          <SelectItem value="OPEN">פתוח לניחושים</SelectItem>
                          <SelectItem value="LOCKED">נעול</SelectItem>
                          <SelectItem value="FINISHED">הסתיים</SelectItem>
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell>
                      <Button variant="ghost" size="icon" onClick={() => handleDelete(round.id)} className="text-destructive hover:bg-destructive/10 hover:text-destructive">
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
