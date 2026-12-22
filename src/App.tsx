import { MotionConfig } from 'framer-motion';
import { IconExplorerProvider } from './context/IconExplorerContext';
import { TopHeader } from './components/TopHeader';
import { IconGrid } from './components/IconGrid';
import { IconPreviewModal } from './components/IconPreviewModal';
import { GlassToaster } from '@/components/liquid-glass/glass-toast';

function IconsPage() {
  return (
    <>
      <TopHeader />
      <IconGrid />
      <IconPreviewModal />
      <GlassToaster side="bottom" align="center" gather={false} />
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
