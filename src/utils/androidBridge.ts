interface NexusAndroidBridgeApi {
  isDefaultLauncher?: () => boolean;
  openHomeChooser?: () => boolean;
  openSystemSettings?: (key: string) => boolean;
  openApp?: (packageName: string) => boolean;
  openExternalUrl?: (url: string) => boolean;
}

declare global {
  interface Window {
    NexusAndroidBridge?: NexusAndroidBridgeApi;
  }
}

export function getAndroidBridge(): NexusAndroidBridgeApi | null {
  return typeof window !== 'undefined' && window.NexusAndroidBridge
    ? window.NexusAndroidBridge
    : null;
}

export function openNativeSettings(key: string): boolean {
  const bridge = getAndroidBridge();
  return bridge?.openSystemSettings ? bridge.openSystemSettings(key) : false;
}

export function openNativeHomeChooser(): boolean {
  const bridge = getAndroidBridge();
  return bridge?.openHomeChooser ? bridge.openHomeChooser() : false;
}

export function openNativeApp(packageName: string): boolean {
  const bridge = getAndroidBridge();
  return bridge?.openApp ? bridge.openApp(packageName) : false;
}

export function openNativeExternalUrl(url: string): boolean {
  if (!url.startsWith('https://')) return false;
  const bridge = getAndroidBridge();
  return bridge?.openExternalUrl ? bridge.openExternalUrl(url) : false;
}
