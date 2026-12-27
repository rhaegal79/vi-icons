import { MotionConfig } from 'framer-motion';
import { IconExplorerProvider, useIconExplorer } from './context/IconExplorerContext';
import { TopHeader } from './components/TopHeader';
import { IconGrid } from './components/IconGrid';
import { IconPreviewModal } from './components/IconPreviewModal';
import { OtherAssetModal } from './components/OtherAssetModal';
import { Toast } from './components/Toast';
import { VI_ENTER } from './lib/motion';

function IconsPage() {
  const { toastMessage } = useIconExplorer();

  return (
    <>
      <TopHeader />
      <IconGrid />
      <IconPreviewModal />
      <OtherAssetModal />
      <Toast message={toastMessage} />
    </>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user" transition={VI_ENTER}>
      <IconExplorerProvider>
        <IconsPage />
      </IconExplorerProvider>
    </MotionConfig>
  );
}
