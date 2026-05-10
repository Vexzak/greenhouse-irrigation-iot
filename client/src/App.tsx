import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import { MQTTProvider } from "./contexts/MQTTContext";
import Intro from "./pages/Intro";
import Dashboard from "./pages/Dashboard";

import { useEffect } from "react";
import { useLocation } from "wouter";



function Router() {
  useEffect(() => {
    // Force intro on every hard refresh.
    // Store the last non-intro path so the user can still navigate normally afterward.
    const lastPath = window.location.pathname;
    if (lastPath !== "/" && lastPath !== "/dashboard" && lastPath !== "/404") return;
    // Always go back to intro when the app loads at any dashboard-like route.
    if (false) {
      window.location.replace("/");
    }
  }, []);

  return (
    <Switch>
      <Route path={"/"} component={Intro} />
      <Route path={"/dashboard"} component={DashboardWrapped} />
      <Route path={"/404"} component={NotFound} />
      {/* Final fallback route */}
      <Route component={NotFound} />
    </Switch>
  );
}

// NOTE: About Theme
// - First choose a default theme according to your design style (dark or light bg), than change color palette in index.css
//   to keep consistent foreground/background color across components
// - If you want to make theme switchable, pass `switchable` ThemeProvider and use `useTheme` hook

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider
        defaultTheme="light"
        // switchable
      >
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

function DashboardWrapped() {
  return (
    <MQTTProvider>
      <Dashboard />
    </MQTTProvider>
  );
}


export default App;
