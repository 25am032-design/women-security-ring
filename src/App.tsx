import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { SidebarNav, SidebarSectionId } from './components/SidebarNav';
import { ParticleField } from './components/ParticleField';
import { DashboardOverview } from './components/DashboardOverview';
import { RingSimulator } from './components/RingSimulator';
import { EmergencyDashboard } from './components/EmergencyDashboard';
import { EmergencyCallDashboard } from './components/EmergencyCallDashboard';
import { EmergencyActivationModal } from './components/EmergencyActivationModal';
import { LandingAndArchitecture } from './components/LandingAndArchitecture';
import { useRescueStateMachine } from './hooks/useRescueStateMachine';

export default function App() {
  const vm = useRescueStateMachine();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [activeSection, setActiveSection] = useState<SidebarSectionId>('command-center');

  const isEmergencyActive = vm.ringState === 'ACTIVE_ALERT';

  // Highlight active sidebar item smoothly as user scrolls through sections
  useEffect(() => {
    const sectionIds: SidebarSectionId[] = [
      'command-center',
      'device-monitor',
      'live-location',
      'emergency-contacts',
      'incident-history',
      'system-settings',
    ];

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveSection(entry.target.id as SidebarSectionId);
          }
        }
      },
      { rootMargin: '-25% 0px -60% 0px', threshold: 0.05 },
    );

    sectionIds.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, []);

  return (
    <div className="luxury-canvas relative min-h-screen text-[#292C24]">
      <ParticleField emergencyActive={isEmergencyActive} />

      {/* Fixed Matte-Black Left Vertical Dashboard Sidebar */}
      <SidebarNav
        collapsed={sidebarCollapsed}
        activeSection={activeSection}
        ringState={vm.ringState}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        onSelectSection={setActiveSection}
      />

      {/* Right-Side Beige & Ivory Main Dashboard Workspace */}
      <div
        className={`relative z-10 flex min-h-screen flex-col transition-all duration-250 ease-out ${
          sidebarCollapsed ? 'lg:pl-[78px]' : 'lg:pl-[252px]'
        }`}
      >
        <main
          id="command-center"
          className="mx-auto w-full max-w-[1260px] flex-1 px-4 pt-6 pb-14 sm:px-6 lg:px-8"
        >
          {/* Top Overview KPI Strip */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          >
            <DashboardOverview
              ringState={vm.ringState}
              callStatus={vm.callStatus}
              currentCallAttempt={vm.currentCallAttempt}
              emergencyNumber={vm.contacts.emergencyNumber || '8825410442'}
              battery={vm.battery}
              charging={vm.charging}
              gpsMode={vm.gpsMode}
              gpsStatusText={vm.gpsStatusText}
              lteStatusText={vm.lteStatusText}
            />
          </motion.div>

          {/* Primary Integrated Grid: Matte-Black Ring Simulator + Hardware & GPS Monitor */}
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.42, delay: 0.05, ease: [0.16, 1, 0.3, 1] }}
            className="mb-6 grid items-stretch gap-6 xl:grid-cols-12"
          >
            <div className="xl:col-span-5">
              <RingSimulator
                ringState={vm.ringState}
                statusTitle={vm.statusTitle}
                statusHint={vm.statusHint}
                holdProgress={vm.holdProgress}
                countdownSec={vm.countdownSec}
                buzzKey={vm.buzzKey}
                silentMode={vm.silentMode}
                charging={vm.charging}
                tapCount={vm.tapCount}
                emergencyNumber={vm.contacts.emergencyNumber || '8825410442'}
                onStartHold={vm.startHold}
                onEndHoldEarly={vm.endHoldEarly}
                onCancelAlert={vm.cancelAlert}
                onSimulateFall={vm.simulateFall}
                onTripleTap={vm.triggerTripleTap}
                onSilentZigZag={vm.triggerSilentZigZag}
                onToggleSilent={vm.toggleSilentMode}
                onToggleCharging={vm.toggleCharging}
                onReset={vm.resetAll}
              />
            </div>

            <div className="xl:col-span-7">
              <EmergencyDashboard
                ringState={vm.ringState}
                callStatus={vm.callStatus}
                currentCallAttempt={vm.currentCallAttempt}
                voiceStatus={vm.voiceStatus}
                emergencyNumber={vm.contacts.emergencyNumber || '8825410442'}
                battery={vm.battery}
                charging={vm.charging}
                gpsStatusText={vm.gpsStatusText}
                gpsActive={vm.gpsActive}
                lteStatusText={vm.lteStatusText}
                lteActive={vm.lteActive}
                micOpen={vm.micOpen}
                speakerOpen={vm.speakerOpen}
                silentMode={vm.silentMode}
                shareLink={vm.shareLink}
                googleMapsUrl={vm.googleMapsUrl}
                gpsLastUpdatedLabel={vm.gpsLastUpdatedLabel}
                trackingStatusLabel={vm.trackingStatusLabel}
                locationShareFeedback={vm.locationShareFeedback}
                notifiedContacts={vm.notifiedContacts}
                gpsMode={vm.gpsMode}
                realGps={vm.realGps}
                gpsMessage={vm.gpsMessage}
                motionEnabled={vm.motionEnabled}
                motionStatus={vm.motionStatus}
                lastGesture={vm.lastGesture}
                trail={vm.trail}
                timelineStages={vm.timelineStages}
                telHref={vm.telHref}
                smsHref={vm.smsHref}
                onLocateMe={vm.locateMe}
                onShareLiveLocation={vm.shareLiveLocation}
                onEnableMotion={vm.enableMotionSensors}
                onOpenActivationScreen={() => vm.setShowActivationScreen(true)}
              />
            </div>
          </motion.div>

          {/* Real-Time Multi-Contact Sequential Emergency Call Dashboard */}
          <div className="mb-6">
            <EmergencyCallDashboard
              ringState={vm.ringState}
              callStatus={vm.callStatus}
              callAttempts={vm.callAttempts}
              activeCallIndex={vm.activeCallIndex}
              currentCallAttempt={vm.currentCallAttempt}
              nextPendingCall={vm.nextPendingCall}
              nextCallCountdown={vm.nextCallCountdown}
              webhookStatus={vm.webhookStatus}
              voiceStatus={vm.voiceStatus}
              activeVoiceName={vm.activeVoiceName}
              onManualDialAttempt={vm.manualDialAttempt}
              onResolveCallAttempt={vm.resolveCallAttempt}
              onReplayVoice={vm.replayAiVoice}
              onCancelEmergency={vm.cancelAlert}
            />
          </div>

          {/* Emergency Contacts, Incident History & System Settings */}
          <LandingAndArchitecture
            contacts={vm.contacts}
            incidents={vm.incidents}
            logs={vm.logs}
            silentMode={vm.silentMode}
            charging={vm.charging}
            gpsMode={vm.gpsMode}
            motionEnabled={vm.motionEnabled}
            onUpdateContact={vm.updateContact}
            onClearHistory={vm.clearIncidentHistory}
            onToggleSilent={vm.toggleSilentMode}
            onToggleCharging={vm.toggleCharging}
            onEnableRealGps={vm.enableRealGps}
            onEnableMotion={vm.enableMotionSensors}
          />
        </main>

        <footer className="border-t border-[#292929] bg-[#F7F4EC] py-5 text-xs text-[#292C24]/75">
          <div className="mx-auto flex max-w-[1260px] flex-wrap items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
            <span className="font-['Sora'] font-bold text-[#292C24]">
              RESCUE NET RING · Autonomous Safety Technology
            </span>
            <span>
              Web prototype invokes tel: dialer & local speech; native/backend telephony handles unattended sequential
              calling
            </span>
          </div>
        </footer>
      </div>

      <EmergencyActivationModal
        open={vm.showActivationScreen}
        callStatus={vm.callStatus}
        callAttempts={vm.callAttempts}
        activeCallIndex={vm.activeCallIndex}
        currentCallAttempt={vm.currentCallAttempt}
        nextCallCountdown={vm.nextCallCountdown}
        voiceStatus={vm.voiceStatus}
        silentMode={vm.silentMode}
        realGps={vm.realGps}
        shareLink={vm.shareLink}
        googleMapsUrl={vm.googleMapsUrl}
        telHref={vm.telHref}
        smsHref={vm.smsHref}
        onManualDialAttempt={vm.manualDialAttempt}
        onResolveCallAttempt={vm.resolveCallAttempt}
        onReplayVoice={vm.replayAiVoice}
        onShareLiveLocation={vm.shareLiveLocation}
        onCloseOverlay={() => vm.setShowActivationScreen(false)}
        onCancelEmergency={vm.cancelAlert}
      />
    </div>
  );
}
