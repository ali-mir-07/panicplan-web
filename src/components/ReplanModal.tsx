import { useNavigate } from 'react-router-dom';
import { Modal, Button } from './ui';
import { usePlan } from '../state/PlanContext';

export function ReplanModal() {
  const { replanModalOpen, closeReplanModal, confirmReplan } = usePlan();
  const navigate = useNavigate();

  const handleConfirm = async () => {
    await confirmReplan();
    navigate('/schedule');
  };

  return (
    <Modal
      open={replanModalOpen}
      onClose={closeReplanModal}
      title="Re-plan the remaining work?"
    >
      <div className="flex flex-col gap-4 text-sm text-ink">
        <ul className="list-disc space-y-2 pl-5 text-muted">
          <li className="text-ink">Done tasks stay</li>
          <li className="text-ink">Remaining hours rebuilt to fit time left</li>
          <li className="text-ink">Skipped chapters re-checked</li>
        </ul>
        <p className="text-xs text-muted">You can undo this once.</p>
        <div className="mt-2 flex flex-wrap justify-end gap-3">
          <Button variant="secondary" onClick={closeReplanModal}>
            Cancel
          </Button>
          <Button variant="primary" onClick={() => void handleConfirm()}>
            Re-plan now
          </Button>
        </div>
      </div>
    </Modal>
  );
}
