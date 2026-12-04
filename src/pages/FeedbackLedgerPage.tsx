import { FeedbackLedgerSection } from '../components/FeedbackLedgerSection';

export function FeedbackLedgerPage() {
  return (
    <div className="py-10">
      <FeedbackLedgerSection syncMoodOnMount />
    </div>
  );
}
