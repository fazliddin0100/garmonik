'use client';

/** Kunlik hisobot tugmasi — chap menyusi yo'q kabinetlar uchun (sarlavhada), formani oynada ochadi. */
import { useState } from 'react';
import { ClipboardCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog';
import DailyReportForm from './DailyReportForm';
import TelegramLinkButton from '@/components/telegram/TelegramLinkButton';

export default function DailyReportButton({ className }: { className?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button type="button" variant="outline" size="sm" className={className} onClick={() => setOpen(true)}>
        <ClipboardCheck /> Kunlik hisobot
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-3xl">
          <DialogTitle className="sr-only">Kunlik hisobot</DialogTitle>
          {open && <TelegramLinkButton className="mb-4" />}
          {open && <DailyReportForm />}
        </DialogContent>
      </Dialog>
    </>
  );
}
