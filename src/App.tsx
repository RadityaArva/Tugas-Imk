import React from "react";
import { CheckCircle2 } from "lucide-react";
import { SylaProvider, useSyla } from "./context/SylaContext";
import { TopNav } from "./components/TopNav";
import { RadarView } from "./components/RadarView";
import { DailyActionView } from "./components/DailyActionView";
import { CalendarSyncView } from "./components/CalendarSyncView";
import { InputParserView } from "./components/InputParserView";
import { ProgressReportView } from "./components/ProgressReportView";
import { SylaAgentDrawer } from "./components/SylaAgentDrawer";
import { ParallaxCanvas, ScrollProgressLine } from "./components/MotionPrimitives";

function SylaShell() {
  const { activeTab, toastMessage } = useSyla();

  return (
    <div className="relative min-h-screen bg-surface text-on-surface">
      <ScrollProgressLine />
      <ParallaxCanvas />

      <div className="relative z-10">
        <TopNav />

        {activeTab === "radar" && <RadarView />}
        {activeTab === "kanban" && <DailyActionView />}
        {activeTab === "kalender" && <CalendarSyncView />}
        {activeTab === "input" && <InputParserView />}
        {activeTab === "laporan" && <ProgressReportView />}
      </div>

      <SylaAgentDrawer />

      {toastMessage && (
        <div className="fixed bottom-20 md:bottom-5 left-1/2 -translate-x-1/2 z-50 max-w-[calc(100vw-2rem)] px-3.5 py-2 rounded-xl bg-surface-container-highest border border-secondary/40 text-on-surface text-[12px] font-medium flex items-center gap-2 shadow-2xl">
          <CheckCircle2 className="w-4 h-4 text-secondary shrink-0" />
          <span className="truncate">{toastMessage}</span>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <SylaProvider>
      <SylaShell />
    </SylaProvider>
  );
}
