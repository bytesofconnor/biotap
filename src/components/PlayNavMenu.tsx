"use client";

import { FieldJournalDrawer } from "@/components/FieldJournalDrawer";

type Props = {
  open: boolean;
  onClose: () => void;
  onOpenGuide?: () => void;
};

export function PlayNavMenu({ open, onClose, onOpenGuide }: Props) {
  return (
    <FieldJournalDrawer
      open={open}
      onClose={onClose}
      onOpenGuide={onOpenGuide}
      chrome="play"
      rootId="play-nav-menu"
      rootTestId="play-nav-menu"
      backdropTestId="play-nav-backdrop"
      drawerTestId="play-nav-drawer"
      navLabel="Play navigation"
    />
  );
}
