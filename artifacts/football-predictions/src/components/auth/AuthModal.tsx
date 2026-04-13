import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useLogin, useRegister, getGetCurrentRoundQueryKey, getGetLeaderboardQueryKey } from "@workspace/api-client-react";
import { useAuth } from "@/lib/auth";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";

const authSchema = z.object({
  username: z.string().min(3, "שם משתמש חייב להכיל לפחות 3 תווים"),
  password: z.string().min(6, "סיסמה חייבת להכיל לפחות 6 תווים"),
});

type AuthValues = z.infer<typeof authSchema>;

export default function AuthModal({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const [activeTab, setActiveTab] = useState<"login" | "register">("login");
  const { login } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const loginMutation = useLogin();
  const registerMutation = useRegister();

  const form = useForm<AuthValues>({
    resolver: zodResolver(authSchema),
    defaultValues: { username: "", password: "" },
  });

  const onSubmit = (data: AuthValues) => {
    const mutation = activeTab === "login" ? loginMutation : registerMutation;
    
    mutation.mutate({ data }, {
      onSuccess: (res) => {
        login(res.token, { id: res.userId, username: res.username, isAdmin: res.isAdmin });
        toast({
          title: activeTab === "login" ? "התחברת בהצלחה" : "נרשמת בהצלחה",
          description: `ברוך הבא, ${res.username}`,
        });
        onOpenChange(false);
        form.reset();
        queryClient.invalidateQueries({ queryKey: getGetCurrentRoundQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetLeaderboardQueryKey() });
      },
      onError: (err) => {
        toast({
          title: "שגיאה",
          description: err.response?.data?.error || "אירעה שגיאה",
          variant: "destructive",
        });
      }
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md text-right" dir="rtl">
        <DialogHeader>
          <DialogTitle className="text-right">התחברות למערכת</DialogTitle>
          <DialogDescription className="text-right">
            התחבר או הירשם כדי להזין ניחושים ולצפות בטבלה.
          </DialogDescription>
        </DialogHeader>

        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)} className="w-full">
          <TabsList className="grid w-full grid-cols-2 mb-4">
            <TabsTrigger value="login">התחברות</TabsTrigger>
            <TabsTrigger value="register">הרשמה</TabsTrigger>
          </TabsList>
          
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="username"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>שם משתמש</FormLabel>
                    <FormControl>
                      <Input placeholder="הזן שם משתמש" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="password"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>סיסמה</FormLabel>
                    <FormControl>
                      <Input type="password" placeholder="הזן סיסמה" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              
              <Button type="submit" className="w-full" disabled={loginMutation.isPending || registerMutation.isPending}>
                {(loginMutation.isPending || registerMutation.isPending) ? "טוען..." : (activeTab === "login" ? "התחבר" : "הירשם")}
              </Button>
            </form>
          </Form>
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
