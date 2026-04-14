import { useToast } from "@/hooks/use-toast"
import {
  Toast,
  ToastClose,
  ToastProvider,
  ToastViewport,
} from "@/components/ui/toast"
import { CheckCircle2, XCircle } from "lucide-react"

export function Toaster() {
  const { toasts } = useToast()

  return (
    <ToastProvider>
      {toasts.map(function ({ id, title, description, action, variant, ...props }) {
        const isDestructive = variant === "destructive"
        return (
          <Toast key={id} variant={variant} {...props}>
            <div className={`shrink-0 ${isDestructive ? "text-destructive" : "text-primary"}`}>
              {isDestructive
                ? <XCircle className="w-4 h-4" />
                : <CheckCircle2 className="w-4 h-4" />
              }
            </div>
            <div className="flex flex-col gap-0.5 min-w-0" dir="rtl">
              {title && (
                <span className="text-sm font-semibold leading-tight">{title}</span>
              )}
              {description && (
                <span className="text-xs text-muted-foreground leading-tight">{description}</span>
              )}
            </div>
            {action}
            <ToastClose />
          </Toast>
        )
      })}
      <ToastViewport />
    </ToastProvider>
  )
}
