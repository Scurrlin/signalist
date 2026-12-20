"use client"

import { Toaster as Sonner, ToasterProps } from "sonner"

const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      theme="light"
      className="toaster group"
      // Keep toasts clear of the home indicator and landscape notch (viewport-fit=cover).
      offset={{
        bottom: "calc(24px + env(safe-area-inset-bottom))",
        right: "max(24px, env(safe-area-inset-right))",
      }}
      mobileOffset={{ bottom: "calc(16px + env(safe-area-inset-bottom))" }}
      style={
        {
          "--normal-bg": "#f0f0f0",
          "--normal-text": "#000000",
          "--normal-border": "#d4d4d4",
        } as React.CSSProperties
      }
      {...props}
    />
  )
}

export { Toaster }
