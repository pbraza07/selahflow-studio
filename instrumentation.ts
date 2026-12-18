export async function register(){
 if(process.env.NEXT_RUNTIME==='nodejs'&&process.env.SELAHFLOW_MESSAGE_WORKER==='true'&&process.env.DATABASE_URL){
  const {startClientMessageWorker}=await import('./server/booking-client-notifications.mjs');
  startClientMessageWorker();
  const {startMembershipRenewalWorker}=await import('./server/membership-renewal-worker.mjs');
  startMembershipRenewalWorker();
  const {startAutomaticAttendanceWorker}=await import('./server/automatic-attendance.mjs');
  startAutomaticAttendanceWorker();
  const {startDailyPaymentReminderWorker}=await import('./server/daily-payment-reminders.mjs');
  startDailyPaymentReminderWorker();
  const {startDiscoveryLocationWorker}=await import('./server/discovery-locations.mjs');
  startDiscoveryLocationWorker();
  const {startTeamBookingPushWorker}=await import('./server/team-booking-push.mjs');
  startTeamBookingPushWorker();
  const {startOwnerPaymentPushWorker}=await import('./server/owner-payment-push.mjs');
  startOwnerPaymentPushWorker();
  const {startCashCommissionWorker}=await import('./server/cash-commission-billing.mjs');
  startCashCommissionWorker();
  const {startGmailConnectionMonitor}=await import('./server/gmail-connection-monitor.mjs');
  startGmailConnectionMonitor();
 }
}
