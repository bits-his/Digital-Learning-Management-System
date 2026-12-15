import { StrictMode } from "react"
import { createRoot } from "react-dom/client"

import "./index.css"
import App from "./App.tsx"
import { ThemeProvider } from "@/components/theme-provider.tsx"
import { Toaster } from "@/components/ui/sonner"
import { AuthProvider } from "@/shared/auth/auth-context"
import { ApplicationsProvider } from "@/shared/data/applications/applications-context"
import { DemoDataProvider } from "@/shared/data/demo-data-context"
import { TooltipProvider } from "@/components/ui/tooltip"

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ThemeProvider>
      <TooltipProvider>
        <AuthProvider>
          <DemoDataProvider>
            <ApplicationsProvider>
              <App />
              <Toaster />
            </ApplicationsProvider>
          </DemoDataProvider>
        </AuthProvider>
      </TooltipProvider>
    </ThemeProvider>
  </StrictMode>
)
