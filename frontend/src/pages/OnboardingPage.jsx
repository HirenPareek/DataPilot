import PageTitle from '../components/PageTitle';
import EmptyState from '../components/ui/EmptyState';
import { Rocket } from 'lucide-react';

export default function OnboardingPage() {
  return (
    <>
      <PageTitle title="Onboarding" description="Set up your DataPilot workspace" />
      <EmptyState
        icon={Rocket}
        title="Onboarding wizard coming soon"
        description="The 4-step setup wizard (org details, upload data, pick metric, invite team) will be built in Phase 14."
      />
    </>
  );
}
