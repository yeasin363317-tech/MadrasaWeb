import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Calendar, Paperclip, ChevronDown, X, ExternalLink, Bell } from 'lucide-react';
import type { Notice } from '@/types';
import { useLanguage } from '@/contexts/LanguageContext';

interface NoticeCardProps {
  notice: Notice;
  expanded?: boolean;
}

function NoticeDetailModal({ notice, onClose }: { notice: Notice; onClose: () => void }) {
  const { t, isBn } = useLanguage();
  const formattedDate = new Date(notice.date).toLocaleDateString(isBn ? 'bn-BD' : 'en-US', {
    year: 'numeric', month: 'long', day: 'numeric',
  });
  const isPdf = notice.attachment?.toLowerCase().endsWith('.pdf');

  return createPortal(
    <div
      className="fixed inset-0 bg-black/60 z-[9999] flex items-center justify-center p-4"
      style={{ animation: 'page-fade-in 200ms ease both' }}
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl w-full max-w-lg max-h-[88vh] overflow-y-auto shadow-2xl"
        onClick={e => e.stopPropagation()}
        style={{ animation: 'page-fade-in 220ms ease both' }}
      >
        {/* Header */}
        <div className="sticky top-0 bg-white border-b border-border px-5 py-4 flex items-start justify-between gap-3 z-10">
          <div className="flex items-center gap-2 flex-1">
            <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
              <Bell size={15} className="text-primary" />
            </div>
            <h3 className="font-bold text-base text-foreground leading-snug">
              {t(notice.title_bn, notice.title_en)}
            </h3>
          </div>
          <button onClick={onClose} className="p-1.5 hover:bg-secondary rounded-lg shrink-0 transition-colors">
            <X size={18} />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {/* Date */}
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Calendar size={12} />
            <span>{formattedDate}</span>
            <span className="badge-green ml-1">{t('প্রকাশিত', 'Published')}</span>
          </div>

          {/* Description */}
          {(notice.description_bn || notice.description_en) && (
            <div className="bg-secondary rounded-xl p-4">
              <p className="text-sm text-foreground leading-relaxed whitespace-pre-wrap">
                {t(notice.description_bn, notice.description_en)}
              </p>
            </div>
          )}

          {/* Attachment */}
          {notice.attachment && (
            <div className="border border-border rounded-xl p-4">
              <p className="text-xs font-semibold text-muted-foreground mb-2">{t('সংযুক্তি', 'Attachment')}</p>
              {isPdf ? (
                <a
                  href={notice.attachment}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-primary-foreground text-sm font-semibold hover:brightness-110 transition-all"
                >
                  <ExternalLink size={14} />
                  {t('PDF খুলুন', 'Open PDF')}
                </a>
              ) : (
                <div className="space-y-2">
                  <img
                    src={notice.attachment}
                    alt="attachment"
                    className="w-full rounded-lg object-contain max-h-64 border border-border"
                    loading="lazy"
                  />
                  <a
                    href={notice.attachment}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs text-primary hover:underline"
                  >
                    <Paperclip size={12} /> {t('সম্পূর্ণ দেখুন', 'View Full')}
                  </a>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}

export default function NoticeCard({ notice, expanded = false }: NoticeCardProps) {
  const { t, isBn } = useLanguage();
  const [showModal, setShowModal] = useState(false);

  const formattedDate = new Date(notice.date).toLocaleDateString(isBn ? 'bn-BD' : 'en-US', {
    year: 'numeric', month: 'long', day: 'numeric',
  });

  const description = t(notice.description_bn, notice.description_en);
  const hasDetails = !!description || !!notice.attachment;

  return (
    <>
      <div
        className={`card-base p-5 hover:border-primary/50 transition-all ${hasDetails ? 'cursor-pointer hover:shadow-sm' : 'cursor-default'}`}
        onClick={() => hasDetails && setShowModal(true)}
      >
        <div className="flex items-start justify-between gap-3 mb-2">
          <h3 className="text-base font-bold text-foreground leading-snug flex-1">
            {t(notice.title_bn, notice.title_en)}
          </h3>
          <span className="badge-green shrink-0">{t('প্রকাশিত', 'Published')}</span>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground mb-3">
          <Calendar size={12} />
          <span>{formattedDate}</span>
        </div>
        {expanded && description && (
          <p className="text-sm text-foreground/80 leading-relaxed whitespace-pre-wrap mb-3">
            {description}
          </p>
        )}
        {!expanded && description && (
          <p className="text-sm text-muted-foreground line-clamp-2 mb-3">{description}</p>
        )}
        {notice.attachment && (
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground mb-2">
            <Paperclip size={12} />
            <span className="text-primary font-medium">{t('সংযুক্তি আছে', 'Has attachment')}</span>
          </div>
        )}
        {hasDetails && (
          <button
            className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline mt-1"
            onClick={e => { e.stopPropagation(); setShowModal(true); }}
          >
            {t('বিস্তারিত দেখুন', 'View Details')}
            <ChevronDown size={13} className="-rotate-90" />
          </button>
        )}
      </div>

      {showModal && <NoticeDetailModal notice={notice} onClose={() => setShowModal(false)} />}
    </>
  );
}
