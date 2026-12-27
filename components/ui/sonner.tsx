"use client"

import { Toaster as Sonner, ToasterProps } from "sonner"

const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      theme="dark"
      className="toaster group"
      // New toasts push older ones up, all fully visible, instead of hiding them in a pile.
      expand
      // Keep toasts clear of the home indicator and landscape notch (viewport-fit=cover).
      offset={{
        bottom: "calc(24px + env(safe-area-inset-bottom))",
        right: "max(24px, env(safe-area-inset-right))",
      }}
      mobileOffset={{ bottom: "calc(16px + env(safe-area-inset-bottom))" }}
      style={
        {
          fontFamily: "inherit",
          "--normal-bg": "var(--color-gray-800)",
          "--normal-text": "var(--color-gray-100)",
          "--normal-border": "var(--color-gray-600)",
        } as React.CSSProperties
      }
      {...props}
    />
  )
}

export { Toaster }
