import { useState } from "react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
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
import { Trophy, LogIn, User } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

const authSchema = z.object({
  username: z.string().min(3, "שם משתמש חייב להכיל לפחות 3 תווים"),
  password: z.string().min(6, "סיסמה חייבת להכיל לפחות 6 תווים"),
  inviteCode: z.string().optional(),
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
    defaultValues: { username: "", password: "", inviteCode: "" },
  });

  const onSubmit = (data: AuthValues) => {
    if (activeTab === "register" && !data.inviteCode?.trim()) {
      form.setError("inviteCode", { message: "יש להזין קוד הצטרפות" });
      return;
    }

    if (activeTab === "login") {
      loginMutation.mutate({ data: { username: data.username, password: data.password } }, {
        onSuccess: (res) => {
          login(res.token, { id: res.userId, username: res.username, isAdmin: res.isAdmin });
          toast({ title: "התחברת בהצלחה", description: `ברוך הבא, ${res.username}` });
          onOpenChange(false);
          form.reset();
          queryClient.invalidateQueries({ queryKey: getGetCurrentRoundQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetLeaderboardQueryKey() });
        },
        onError: (err) => {
          const data = (err as any).response?.data;
          const field = data?.field as "username" | "password" | undefined;
          const message = data?.error || "אירעה שגיאה";
          if (field === "username" || field === "password") {
            form.setError(field, { message });
          } else {
            toast({ title: "שגיאה", description: message, variant: "destructive" });
          }
        }
      });
    } else {
      registerMutation.mutate({ data: { username: data.username, password: data.password, inviteCode: data.inviteCode } }, {
        onSuccess: (res) => {
          login(res.token, { id: res.userId, username: res.username, isAdmin: res.isAdmin });
          toast({ title: "נרשמת בהצלחה", description: `ברוך הבא, ${res.username}` });
          onOpenChange(false);
          form.reset();
          queryClient.invalidateQueries({ queryKey: getGetCurrentRoundQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetLeaderboardQueryKey() });
        },
        onError: (err) => {
          toast({
            title: "שגיאה",
            description: (err as any).response?.data?.error || "אירעה שגיאה",
            variant: "destructive",
          });
        }
      });
    }
  };

  const isPending = loginMutation.isPending || registerMutation.isPending;
  const isRegister = activeTab === "register";

  const handleTabChange = (v: string) => {
    setActiveTab(v as "login" | "register");
    form.reset();
    form.clearErrors();
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm p-0 overflow-hidden rounded-2xl border-0 shadow-2xl" dir="rtl">
        <div className="bg-primary px-6 py-5 flex items-center gap-4">
          <div className="bg-white/20 rounded-full p-2 shrink-0">
            <Trophy className="w-5 h-5 text-white" />
          </div>
          <div>
            <AnimatePresence mode="wait">
              <motion.h2
                key={activeTab}
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 6 }}
                transition={{ duration: 0.18 }}
                className="text-white font-bold text-lg leading-tight"
              >
                {isRegister ? "הרשמה למערכת" : "התחברות למערכת"}
              </motion.h2>
            </AnimatePresence>
            <p className="text-white/70 text-xs mt-0.5">תחרות ניחושים - פלייאוף ליגת העל</p>
          </div>
        </div>

        <div className="px-6 pt-5 pb-6">
          <Tabs value={activeTab} onValueChange={handleTabChange} className="w-full">
            <TabsList className="grid w-full grid-cols-2 mb-5 rounded-xl bg-muted h-10">
              <TabsTrigger value="login" className="rounded-lg text-sm font-medium data-[state=active]:bg-background data-[state=active]:shadow-sm gap-2">
                <LogIn className="w-3.5 h-3.5 shrink-0" />
                התחברות
              </TabsTrigger>
              <TabsTrigger value="register" className="rounded-lg text-sm font-medium data-[state=active]:bg-background data-[state=active]:shadow-sm gap-2">
                <User className="w-3.5 h-3.5 shrink-0" />
                הרשמה
              </TabsTrigger>
            </TabsList>

            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.15 }}
              >
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                    <FormField
                      control={form.control}
                      name="username"
                      render={({ field }) => (
                        <FormItem className="text-right">
                          <FormLabel className="text-sm font-medium text-foreground block text-right">שם משתמש</FormLabel>
                          <FormControl>
                            <Input
                              placeholder="הזן שם משתמש"
                              className="h-11 rounded-xl border-muted-foreground/20 bg-muted/40 focus-visible:ring-primary/40 text-right"
                              autoComplete="username"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage className="text-right" />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="password"
                      render={({ field }) => (
                        <FormItem className="text-right">
                          <FormLabel className="text-sm font-medium text-foreground block text-right">סיסמה</FormLabel>
                          <FormControl>
                            <Input
                              type="password"
                              placeholder="הזן סיסמה"
                              className="h-11 rounded-xl border-muted-foreground/20 bg-muted/40 focus-visible:ring-primary/40 text-right"
                              autoComplete={activeTab === "login" ? "current-password" : "new-password"}
                              {...field}
                            />
                          </FormControl>
                          <FormMessage className="text-right" />
                        </FormItem>
                      )}
                    />

                    {isRegister && (
                      <FormField
                        control={form.control}
                        name="inviteCode"
                        render={({ field }) => (
                          <FormItem className="text-right">
                            <FormLabel className="text-sm font-medium text-foreground block text-right">קוד הצטרפות</FormLabel>
                            <FormControl>
                              <Input
                                placeholder="הזן קוד הצטרפות"
                                className="h-11 rounded-xl border-muted-foreground/20 bg-muted/40 focus-visible:ring-primary/40 text-right font-mono tracking-wider"
                                autoComplete="off"
                                {...field}
                              />
                            </FormControl>
                            <FormMessage className="text-right" />
                          </FormItem>
                        )}
                      />
                    )}

                    <Button
                      type="submit"
                      className="w-full h-11 rounded-xl text-base font-semibold mt-2 shadow-sm"
                      disabled={isPending}
                    >
                      {isPending ? "טוען..." : isRegister ? "הירשם" : "התחבר"}
                    </Button>
                  </form>
                </Form>
              </motion.div>
            </AnimatePresence>
          </Tabs>
        </div>
      </DialogContent>
    </Dialog>
  );
}
