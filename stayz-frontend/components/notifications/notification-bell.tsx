'use client';

import { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Bell,
  CheckCheck,
  CheckCircle2,
  Clock,
  XCircle,
  AlertCircle,
  Star,
  Trash2,
  Loader2,
  CalendarDays,
} from 'lucide-react';
import { notificationsApi } from '@/lib/api';
import { NotificationItem, NotificationType } from '@/types';
import { useAuth } from '@/hooks';
import { toast } from 'sonner';

function formatTimeAgo(dateString: string): string {
  try {
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    if (diffMs < 0) return 'Just now';
    const diffMins = Math.floor(diffMs / (1000 * 60));
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    const diffDays = Math.floor(diffHours / 24);
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  } catch {
    return dateString;
  }
}

function getNotificationVisuals(type: NotificationType) {
  switch (type) {
    case 'BOOKING_REQUEST':
      return {
        icon: <Clock className="w-4 h-4 text-amber-600" />,
        bg: 'bg-amber-50 border-amber-100',
      };
    case 'BOOKING_CONFIRMED':
      return {
        icon: <CheckCircle2 className="w-4 h-4 text-emerald-600" />,
        bg: 'bg-emerald-50 border-emerald-100',
      };
    case 'BOOKING_REJECTED':
      return {
        icon: <XCircle className="w-4 h-4 text-rose-600" />,
        bg: 'bg-rose-50 border-rose-100',
      };
    case 'BOOKING_CANCELLED':
    case 'BOOKING_EXPIRED':
      return {
        icon: <AlertCircle className="w-4 h-4 text-stone-500" />,
        bg: 'bg-stone-100 border-stone-200',
      };
    case 'NEW_REVIEW':
      return {
        icon: <Star className="w-4 h-4 text-[#E8A838] fill-[#E8A838]" />,
        bg: 'bg-amber-50/80 border-amber-100',
      };
    case 'HOST_APPLICATION_SUBMITTED':
      return {
        icon: <Clock className="w-4 h-4 text-amber-600" />,
        bg: 'bg-amber-50 border-amber-100',
      };
    case 'HOST_APPLICATION_APPROVED':
      return {
        icon: <CheckCircle2 className="w-4 h-4 text-emerald-600" />,
        bg: 'bg-emerald-50 border-emerald-100',
      };
    case 'HOST_APPLICATION_REJECTED':
      return {
        icon: <XCircle className="w-4 h-4 text-rose-600" />,
        bg: 'bg-rose-50 border-rose-100',
      };
    default:
      return {
        icon: <CalendarDays className="w-4 h-4 text-stone-600" />,
        bg: 'bg-stone-50 border-stone-100',
      };
  }
}

export function NotificationBell() {
  const { user, isAuthenticated } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const queryClient = useQueryClient();

  // Poll unread count every 30 seconds - strictly scoped to user ID
  const { data: unreadData } = useQuery({
    queryKey: ['notifications', user?.id, 'unread-count'],
    queryFn: notificationsApi.getUnreadCount,
    enabled: !!isAuthenticated && !!user?.id,
    refetchInterval: 30000,
  });

  // Fetch full notifications list when open - strictly scoped to user ID
  const { data: notifications = [], isLoading } = useQuery({
    queryKey: ['notifications', user?.id],
    queryFn: notificationsApi.getMyNotifications,
    enabled: isOpen && !!isAuthenticated && !!user?.id,
  });

  const unreadCount = unreadData?.unreadCount ?? 0;

  // Mark all mutation
  const markAllMutation = useMutation({
    mutationFn: notificationsApi.markAllAsRead,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications', user?.id] });
      queryClient.invalidateQueries({ queryKey: ['notifications', user?.id, 'unread-count'] });
      toast.success('All marked as read');
    },
  });

  // Mark single as read mutation
  const markReadMutation = useMutation({
    mutationFn: (id: number) => notificationsApi.markAsRead(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications', user?.id] });
      queryClient.invalidateQueries({ queryKey: ['notifications', user?.id, 'unread-count'] });
    },
  });

  // Delete mutation
  const deleteMutation = useMutation({
    mutationFn: (id: number) => notificationsApi.deleteNotification(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications', user?.id] });
      queryClient.invalidateQueries({ queryKey: ['notifications', user?.id, 'unread-count'] });
    },
  });

  // Close when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  const handleItemClick = (item: NotificationItem) => {
    if (!item.isRead) {
      markReadMutation.mutate(item.id);
    }
    if (item.link) {
      setIsOpen(false);
      router.push(item.link);
    }
  };

  if (!isAuthenticated || !user) {
    return null;
  }

  return (
    <div className="relative" ref={containerRef}>
      {/* Bell Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label="Open notifications"
        className="relative p-2 rounded-full text-stone-700 hover:text-stone-950 hover:bg-stone-100 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#6E1E2A] cursor-pointer"
      >
        <Bell className="w-5 h-5 text-[#1E1E1E]" />

        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#6E1E2A] text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-white animate-in zoom-in-50 duration-200">
            {unreadCount > 99 ? '99+' : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-xl border border-stone-200/80 z-50 overflow-hidden animate-in fade-in-0 zoom-in-95 duration-150">
          {/* Header */}
          <div className="px-4 py-3.5 border-b border-stone-100 flex items-center justify-between bg-stone-50/50">
            <div className="flex items-center gap-2">
              <h3 className="font-semibold text-sm text-[#1E1E1E]">Notifications</h3>
              {unreadCount > 0 && (
                <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#6E1E2A]/10 text-[#6E1E2A]">
                  {unreadCount} new
                </span>
              )}
            </div>

            {unreadCount > 0 && (
              <button
                type="button"
                onClick={() => markAllMutation.mutate()}
                disabled={markAllMutation.isPending}
                className="text-xs font-medium text-stone-500 hover:text-[#6E1E2A] transition-colors flex items-center gap-1 cursor-pointer disabled:opacity-50"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                Mark all read
              </button>
            )}
          </div>

          {/* List Area */}
          <div className="max-h-[380px] overflow-y-auto divide-y divide-stone-100">
            {isLoading ? (
              <div className="py-12 flex flex-col items-center justify-center text-stone-400 gap-2">
                <Loader2 className="w-5 h-5 animate-spin text-[#6E1E2A]" />
                <span className="text-xs font-medium">Loading notifications...</span>
              </div>
            ) : notifications.length === 0 ? (
              <div className="py-12 px-6 text-center">
                <div className="w-10 h-10 rounded-full bg-stone-100 flex items-center justify-center mx-auto mb-2 text-stone-400">
                  <Bell className="w-5 h-5 opacity-60" />
                </div>
                <p className="text-xs font-semibold text-stone-700">All caught up!</p>
                <p className="text-[11px] text-stone-400 mt-0.5">
                  You have no new alerts. Updates regarding your trips and listings will appear here.
                </p>
              </div>
            ) : (
              notifications.map((n) => {
                const visual = getNotificationVisuals(n.type);
                return (
                  <div
                    key={n.id}
                    onClick={() => handleItemClick(n)}
                    className={`group relative p-3.5 flex items-start gap-3 hover:bg-stone-50/80 transition-colors cursor-pointer ${
                      !n.isRead ? 'bg-[#6E1E2A]/[0.03]' : ''
                    }`}
                  >
                    {/* Visual Icon */}
                    <div
                      className={`w-8 h-8 rounded-full border flex items-center justify-center flex-shrink-0 ${visual.bg}`}
                    >
                      {visual.icon}
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0 pr-4">
                      <p
                        className={`text-xs leading-relaxed line-clamp-2 ${
                          !n.isRead ? 'font-semibold text-stone-900' : 'font-normal text-stone-600'
                        }`}
                      >
                        {n.message}
                      </p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-[10px] text-stone-400 font-medium">
                          {formatTimeAgo(n.creationDate)}
                        </span>
                        {n.link && (
                          <span className="text-[10px] font-semibold text-[#6E1E2A] group-hover:underline">
                            View details →
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Unread indicator */}
                    {!n.isRead && (
                      <span className="w-2 h-2 rounded-full bg-[#6E1E2A] absolute top-4 right-3" />
                    )}

                    {/* Delete action on hover */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteMutation.mutate(n.id);
                      }}
                      title="Delete notification"
                      className="opacity-0 group-hover:opacity-100 p-1 rounded-md text-stone-400 hover:text-stone-700 hover:bg-stone-200/50 transition-all absolute right-2 bottom-2"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}
