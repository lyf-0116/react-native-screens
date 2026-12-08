import React from 'react';
import { Freeze } from 'react-freeze';

interface FreezeWrapperProps {
  freeze: boolean;
  children: React.ReactNode;
}

const STABLE_FREEZE_FRAMES = 2;

function useStableFreeze(freeze: boolean): boolean {
  const [stableFreeze, setStableFreeze] = React.useState(false);

  React.useEffect(() => {
    if (!freeze) {
      setStableFreeze(false);
      return;
    }

    let cancelled = false;
    let frameHandle: ReturnType<typeof requestAnimationFrame> | undefined;
    let frames = 0;

    const scheduleFrame = () => {
      frameHandle = requestAnimationFrame(() => {
        frames += 1;
        if (frames >= STABLE_FREEZE_FRAMES) {
          if (!cancelled) {
            setStableFreeze(true);
          }
          return;
        }
        scheduleFrame();
      });
    };

    scheduleFrame();

    return () => {
      cancelled = true;
      if (frameHandle !== undefined) {
        cancelAnimationFrame(frameHandle);
      }
    };
  }, [freeze]);

  return stableFreeze;
}

function DelayedFreeze({ freeze, children }: FreezeWrapperProps) {
  const stableFreeze = useStableFreeze(freeze);

  return <Freeze freeze={freeze && stableFreeze}>{children}</Freeze>;
}

export default DelayedFreeze;
