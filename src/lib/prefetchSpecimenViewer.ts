let viewerModule: Promise<unknown> | null = null;

export function loadSpecimenViewerModule() {
  if (!viewerModule) {
    viewerModule = import("@/components/SpecimenViewer3D").catch((error) => {
      viewerModule = null;
      throw error;
    });
  }
  return viewerModule;
}

export function prefetchSpecimenViewer() {
  void loadSpecimenViewerModule().catch(() => {
    viewerModule = null;
  });
}

export function resetSpecimenViewerPrefetchForTests() {
  viewerModule = null;
}
