"use client";

import { Bell } from "lucide-react";
import { useEffect, useState } from "react";
import type { NotificationView } from "@/lib/hypothesis-types";

type NotificationsResponse = {
  notifications: NotificationView[];
  unreadCount: number;
};

export function InboxPopover() {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [notifications, setNotifications] = useState<NotificationView[]>([]);
  const unreadCount = notifications.filter((item) => !item.readAt).length;

  const load = async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/notifications");
      const payload = await response.json() as NotificationsResponse;
      if (response.ok) {
        setNotifications(payload.notifications ?? []);
      }
    } finally {
      setLoading(false);
    }
  };

  const markAllRead = async () => {
    const response = await fetch("/api/notifications", {
      body: JSON.stringify({ all: true }),
      headers: { "Content-Type": "application/json" },
      method: "PATCH",
    });
    const payload = await response.json() as NotificationsResponse;
    if (response.ok) {
      setNotifications(payload.notifications ?? []);
    }
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="relative">
      <button
        aria-expanded={open}
        aria-label="站内提醒"
        className="relative inline-flex h-10 items-center justify-center rounded-[6px] border border-[var(--gar-border)] bg-white px-3 text-[13px] font-semibold"
        onClick={() => setOpen((value) => !value)}
        title="站内提醒"
        type="button"
      >
        <Bell aria-hidden="true" className="size-4" />
        {unreadCount > 0 ? (
          <span className="ml-2 text-xs text-[var(--gar-brand)]">{unreadCount}</span>
        ) : null}
      </button>
      {open ? (
        <section className="absolute right-0 z-20 mt-2 w-[320px] rounded-[8px] border border-[var(--gar-border)] bg-white p-3 shadow-lg">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold">站内提醒</h2>
            <button
              className="text-xs font-semibold text-[var(--gar-brand)] disabled:text-[var(--gar-text-muted)]"
              disabled={unreadCount === 0}
              onClick={markAllRead}
              type="button"
            >
              全部已读
            </button>
          </div>
          {loading ? (
            <p className="text-xs text-[var(--gar-text-secondary)]">读取中</p>
          ) : notifications.length === 0 ? (
            <p className="text-xs leading-5 text-[var(--gar-text-secondary)]">暂无提醒。</p>
          ) : (
            <div className="grid max-h-[360px] gap-2 overflow-auto">
              {notifications.slice(0, 8).map((item) => (
                <a
                  className="rounded-[6px] bg-[var(--gar-surface-alt)] p-3"
                  href={item.hypothesisId ? `/hypotheses/${item.hypothesisId}` : "/hypotheses"}
                  key={item.id}
                >
                  <p className="text-[13px] font-semibold leading-5">{item.title}</p>
                  <p className="mt-1 line-clamp-2 text-xs leading-5 text-[var(--gar-text-secondary)]">
                    {item.body}
                  </p>
                  {!item.readAt ? (
                    <span className="mt-2 inline-flex text-[11px] font-semibold text-[var(--gar-brand)]">
                      未读
                    </span>
                  ) : null}
                </a>
              ))}
            </div>
          )}
        </section>
      ) : null}
    </div>
  );
}
