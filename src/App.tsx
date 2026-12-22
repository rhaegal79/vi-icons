import { MotionConfig } from 'framer-motion';
import { IconExplorerProvider, useIconExplorer } from './context/IconExplorerContext';
import { TopHeader } from './components/TopHeader';
import { IconGrid } from './components/IconGrid';
import { IconPreviewModal } from './components/IconPreviewModal';
import { Toast } from './components/Toast';

function IconsPage() {
  const { toastMessage } = useIconExplorer();

  return (
    <>
      <TopHeader />
      <IconGrid />
      <IconPreviewModal />
      <Toast message={toastMessage} />
    </>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <IconExplorerProvider>
        <IconsPage />
      </IconExplorerProvider>
    </MotionConfig>
  );
}
