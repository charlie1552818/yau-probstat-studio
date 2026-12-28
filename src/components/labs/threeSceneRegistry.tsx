import { lazy } from 'react';

export const THREE_LAB_IDS: ReadonlySet<string> = new Set([
  'ps-copula-tail',
  'ps-mcmc-metropolis',
  'ps-cr-mle',
  'ps-james-stein-shrink',
  'ps-glrt-wilks',
  'ps-bayes-kalman',
]);

export const LazyThreeScene = lazy(() =>
  import('./ThreeProbStatScenes').then((mod) => ({
    default: function ThreeSceneDispatcher({ labId }: { labId: string }) {
      const Comp = mod.THREE_SCENES[labId];
      return Comp ? <Comp /> : null;
    },
  })),
);
