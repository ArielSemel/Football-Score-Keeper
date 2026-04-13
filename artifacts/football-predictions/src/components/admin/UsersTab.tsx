import { 
  useAdminGetUsers, 
  getAdminGetUsersQueryKey,
  useAdminDeleteUser
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Trash2, UserCog } from "lucide-react";

export default function UsersTab() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const { data: users, isLoading } = useAdminGetUsers({
    query: { queryKey: getAdminGetUsersQueryKey() }
  });

  const deleteMutation = useAdminDeleteUser();

  const handleDelete = (id: number, username: string) => {
    if (!window.confirm(`האם אתה בטוח שברצונך למחוק את המשתמש ${username}? כל הניחושים שלו יימחקו גם כן.`)) return;
    
    deleteMutation.mutate({ id }, {
      onSuccess: () => {
        toast({ title: "משתמש נמחק", description: "המשתמש נמחק בהצלחה" });
        queryClient.invalidateQueries({ queryKey: getAdminGetUsersQueryKey() });
      }
    });
  };

  return (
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
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="text-right w-[80px]">ID</TableHead>
                  <TableHead className="text-right">שם משתמש</TableHead>
                  <TableHead className="text-right">סך נקודות</TableHead>
                  <TableHead className="text-right w-[100px]">פעולות</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.map(user => (
                  <TableRow key={user.id}>
                    <TableCell className="font-mono text-muted-foreground">{user.id}</TableCell>
                    <TableCell className="font-medium flex items-center gap-2">
                      <UserCog className="w-4 h-4 text-muted-foreground" />
                      {user.username}
                    </TableCell>
                    <TableCell className="font-bold text-primary">{user.totalPoints}</TableCell>
                    <TableCell>
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        onClick={() => handleDelete(user.id, user.username)} 
                        className="text-destructive hover:bg-destructive/10 hover:text-destructive h-8"
                      >
                        <Trash2 className="w-4 h-4 ml-1" /> מחק
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
