import React, { useEffect, useRef } from 'react';
import { requireOptionalNativeModule } from 'expo';
import { WebView } from 'react-native-webview';
import { gaitDetector } from './stepModel';

const native = requireOptionalNativeModule<{
  startMotion?(): boolean;
  stopMotion(): void;
  addListener(
    name: 'motionSamples',
    cb: (event: { samples: number[][] }) => void,
  ): { remove(): void };
}>('GymFlowVision');

// Compatibility path for an older installation without native samples.
const source = {
  baseUrl: 'https://localhost/',
  html:
    '<!doctype html><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\'"><script>' +
    'let batch=[];window.addEventListener("devicemotion",e=>{const a=e.accelerationIncludingGravity;if(!a || ![a.x,a.y,a.z].every(Number.isFinite))return;' +
    'batch.push([performance.now(),Math.hypot(a.x,a.y,a.z)]);if(batch.length>=32)flush()});' +
    'function flush(){if(batch.length)window.ReactNativeWebView.postMessage(JSON.stringify(batch.splice(0)))}setInterval(flush,260);</script>',
};

export function MotionSteps({
  onBatch,
  onFail,
}: {
  onBatch: (n: number) => void;
  onFail: () => void;
}) {
  const detect = useRef(gaitDetector());
  const last = useRef(Date.now());
  useEffect(() => {
    let live = true;
    let subscription: { remove(): void } | undefined;
    if (native?.startMotion) {
      try {
        const step = gaitDetector();
        subscription = native.addListener('motionSamples', ({ samples }) => {
          if (!live) return;
          let count = 0;
          for (const [time, magnitude] of samples) count += step(time, magnitude);
          last.current = Date.now();
          onBatch(count);
        });
        if (!native.startMotion()) onFail();
      } catch {
        onFail();
      }
    }
    const timer = setInterval(() => {
      if (Date.now() - last.current > 8500) onFail();
    }, 1000);
    return () => {
      live = false;
      clearInterval(timer);
      subscription?.remove();
      if (native?.startMotion) native.stopMotion();
    };
  }, [onFail, onBatch]);
  if (native?.startMotion) return null;
  return (
    <WebView
      source={source}
      originWhitelist={['https://localhost']}
      onShouldStartLoadWithRequest={(r) =>
        r.url === 'https://localhost/' || r.url === 'about:blank'
      }
      allowFileAccess={false}
      domStorageEnabled={false}
      pointerEvents="none"
      containerStyle={{
        position: 'absolute',
        left: 0,
        top: 0,
        width: 2,
        height: 2,
        opacity: 0,
      }}
      onError={onFail}
      onRenderProcessGone={onFail}
      onMessage={(event) => {
        try {
          const samples = JSON.parse(event.nativeEvent.data);
          if (!Array.isArray(samples) || !samples.length || samples.length > 32) return;
          let steps = 0;
          for (const [time, acc] of samples) steps += detect.current(time, acc);
          last.current = Date.now();
          onBatch(steps);
        } catch {
          onFail();
        }
      }}
    />
  );
}
