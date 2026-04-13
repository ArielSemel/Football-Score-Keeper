import { 
  useAdminResetPredictions,
  useAdminFullReset
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { AlertTriangle, DatabaseZap } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";

export default function ResetTab() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const resetPredictionsMutation = useAdminResetPredictions();
  const fullResetMutation = useAdminFullReset();

  const handleResetPredictions = () => {
    if (!window.prompt('פעולה זו תמחק את כל הניחושים, התוצאות והנקודות! הקלד "איפוס" כדי לאשר:') === 'איפוס') return;
    
    resetPredictionsMutation.mutate(undefined, {
      onSuccess: () => {
        toast({ title: "איפוס עונה הושלם", description: "כל הניחושים והתוצאות נמחקו בהצלחה." });
        queryClient.invalidateQueries(); // Invalidate everything
      },
      onError: (err) => {
        toast({ title: "שגיאה", description: "אירעה שגיאה בעת האיפוס", variant: "destructive" });
      }
    });
  };

  const handleFullReset = () => {
    if (!window.prompt('אזהרה חמורה! פעולה זו תמחק את כל המידע במסד הנתונים כולל משתמשים! הקלד "מחיקה מלאה" כדי לאשר:') === 'מחיקה מלאה') return;
    
    fullResetMutation.mutate(undefined, {
      onSuccess: () => {
        toast({ title: "איפוס מלא הושלם", description: "כל המידע נמחק ממסד הנתונים." });
        setTimeout(() => window.location.reload(), 1500); // Force reload
      },
      onError: (err) => {
        toast({ title: "שגיאה", description: "אירעה שגיאה בעת האיפוס המלא", variant: "destructive" });
      }
    });
  };

  return (
    <div className="space-y-6">
      <Card className="border-amber-200 shadow-sm">
        <CardHeader className="bg-amber-50/50 pb-4">
          <CardTitle className="text-amber-800 flex items-center gap-2">
            <DatabaseZap className="w-5 h-5" />
            איפוס עונה (ניחושים ותוצאות)
          </CardTitle>
          <CardDescription className="text-amber-700/80">
            פעולה זו מיועדת לתחילת עונה חדשה. היא תמחק את כל הניחושים של המשתמשים, תאפס את כל התוצאות, ותאפס את הניקוד של כולם ל-0. המחזורים והמשחקים עצמם לא יימחקו.
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-6">
          <Button 
            variant="outline" 
            className="border-amber-300 text-amber-700 hover:bg-amber-100"
            onClick={handleResetPredictions}
            disabled={resetPredictionsMutation.isPending}
          >
            {resetPredictionsMutation.isPending ? "מבצע איפוס..." : "בצע איפוס עונה (שמור מחזורים ומשחקים)"}
          </Button>
        </CardContent>
      </Card>

      <Card className="border-destructive/30 shadow-sm">
        <CardHeader className="bg-destructive/5 pb-4">
          <CardTitle className="text-destructive flex items-center gap-2">
            <AlertTriangle className="w-5 h-5" />
            איפוס מלא - מחיקת כל הנתונים
          </CardTitle>
          <CardDescription className="text-destructive/80">
            אזור סכנה! פעולה זו תמחק את כל תוכן מסד הנתונים: מחזורים, משחקים, משתמשים (פרט למשתמש מנהל הדיפולטיבי) וניחושים. פעולה זו לא ניתנת לביטול!
          </CardDescription>
        </CardHeader>
        <CardContent className="pt-6">
          <Button 
            variant="destructive" 
            onClick={handleFullReset}
            disabled={fullResetMutation.isPending}
          >
            {fullResetMutation.isPending ? "מבצע מחיקה מלאה..." : "מחק את כל הנתונים מהמערכת!"}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
