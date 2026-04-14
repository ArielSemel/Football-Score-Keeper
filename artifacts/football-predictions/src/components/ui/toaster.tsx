import { useToast } from "@/hooks/use-toast"
import {
  Toast,
  ToastClose,
  ToastProvider,
  ToastViewport,
} from "@/components/ui/toast"

export function Toaster() {
  const { toasts } = useToast()

  return (
    <ToastProvider>
      {toasts.map(function ({ id, title, description, action, ...props }) {
        return (
          <Toast key={id} {...props}>
            <div className="flex items-center gap-2 text-sm font-medium whitespace-nowrap" dir="rtl">
              {title && <span>{title}</span>}
              {title && description && (
                <span className="opacity-40 text-xs">·</span>
              )}
              {description && (
                <span className="opacity-75 font-normal">{description}</span>
              )}
            </div>
            {action}
            <ToastClose className="relative opacity-60 hover:opacity-100 mr-1" />
          </Toast>
        )
      })}
      <ToastViewport />
    </ToastProvider>
  )
}
