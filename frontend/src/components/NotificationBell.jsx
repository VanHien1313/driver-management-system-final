import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useI18n } from '../i18n';
import { getMyNotifications, getMyUnreadNotificationCount, markMyNotificationAsRead, markAllMyNotificationsAsRead } from '../api/meApi';
import { useAuth } from '../context/AuthContext';

export default function NotificationBell() {
  const { t, language } = useI18n();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [unreadCount, setUnreadCount] = useState(0);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  
  const drawerRef = useRef(null);
  const unreadCountRef = useRef(unreadCount);
  const isDrawerOpenRef = useRef(isDrawerOpen);
  const stopPollingRef = useRef(false);

  useEffect(() => {
    unreadCountRef.current = unreadCount;
    isDrawerOpenRef.current = isDrawerOpen;
  }, [unreadCount, isDrawerOpen]);

  useEffect(() => {
    if (!user) return;
    
    fetchUnreadCount();
    
    const interval = setInterval(() => {
      if (stopPollingRef.current) {
        clearInterval(interval);
        return;
      }
      if (!document.hidden) {
        fetchUnreadCount(true);
      }
    }, 30000);

    const handleVisibility = () => {
      if (stopPollingRef.current) return;
      if (!document.hidden) {
        fetchUnreadCount(true);
      }
    };
    
    const handleAction = () => {
      fetchUnreadCount();
      if (isDrawerOpenRef.current) {
        fetchNotifications(true);
      }
    };
    
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('notifications-action', handleAction);
    
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('notifications-action', handleAction);
    };
  }, [user]);

  useEffect(() => {
    function handleClickOutside(event) {
      if (drawerRef.current && !drawerRef.current.contains(event.target)) {
        setIsDrawerOpen(false);
      }
    }
    if (isDrawerOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      fetchNotifications();
    } else {
      document.removeEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isDrawerOpen]);

  useEffect(() => {
    const handleEsc = (e) => {
      if (e.key === 'Escape') {
        setIsDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, []);

  const fetchUnreadCount = async (isPolling = false) => {
    try {
      const res = await getMyUnreadNotificationCount();
      const newCount = res.data.data.unread_count;
      if (newCount !== unreadCountRef.current) {
        setUnreadCount(newCount);
        window.dispatchEvent(new CustomEvent('notifications-changed'));
        if (isDrawerOpenRef.current && isPolling) {
          fetchNotifications(true);
        }
      }
    } catch (err) {
      if (err.response?.status === 401) {
        stopPollingRef.current = true;
      }
    }
  };

  const fetchNotifications = async (silent = false) => {
    try {
      if (!silent) setIsLoading(true);
      const res = await getMyNotifications({ skip: 0, limit: 10 });
      setNotifications(res.data.data);
    } catch (err) {
      console.error(err);
    } finally {
      if (!silent) setIsLoading(false);
    }
  };

  const handleMarkAsRead = async (id, e) => {
    if (e) e.stopPropagation();
    try {
      await markMyNotificationAsRead(id);
      fetchUnreadCount();
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n));
      window.dispatchEvent(new CustomEvent('notifications-action-sync'));
    } catch (err) {
      console.error(err);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await markAllMyNotificationsAsRead();
      setUnreadCount(0);
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
      window.dispatchEvent(new CustomEvent('notifications-action-sync'));
    } catch (err) {
      console.error(err);
    }
  };

  const handleNotificationClick = async (noti) => {
    if (!noti.is_read) {
      await handleMarkAsRead(noti.id);
    }
    setIsDrawerOpen(false);
    navigate('/notifications?id=' + noti.id);
  };

  const displayCount = unreadCount > 99 ? '99+' : unreadCount;

  return (
    <div className="relative" ref={drawerRef}>
      <button
        onClick={() => setIsDrawerOpen(!isDrawerOpen)}
        className="relative p-2 text-gray-500 hover:text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500 rounded-full"
        aria-label={t('notifications.title')}
      >
        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
        </svg>
        {unreadCount > 0 && (
          <span className="absolute top-0 right-0 inline-flex items-center justify-center px-1.5 py-0.5 text-[10px] font-bold leading-none text-white transform translate-x-1/4 -translate-y-1/4 bg-red-600 rounded-full ring-2 ring-white">
            {displayCount}
          </span>
        )}
      </button>

      {isDrawerOpen && (
        <div className="absolute right-0 mt-2 w-[calc(100vw-2rem)] sm:w-96 bg-white rounded-lg shadow-xl ring-1 ring-black ring-opacity-5 z-50 overflow-hidden flex flex-col max-h-[80vh] md:w-[420px]">
          <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200 bg-gray-50">
            <h3 className="text-sm font-semibold text-gray-900">{t('notifications.title')}</h3>
            {unreadCount > 0 && (
              <button onClick={handleMarkAllAsRead} className="text-xs text-blue-600 hover:text-blue-800 font-medium">
                {t('notifications.markAllAsRead')}
              </button>
            )}
          </div>
          
          <div className="flex-1 overflow-y-auto">
            {isLoading ? (
              <div className="p-4 text-center text-sm text-gray-500">{t('common.loading')}</div>
            ) : notifications.length === 0 ? (
              <div className="p-6 text-center text-sm text-gray-500 flex flex-col items-center">
                <svg className="w-12 h-12 text-gray-300 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" /></svg>
                {t('notifications.empty')}
              </div>
            ) : (
              <ul className="divide-y divide-gray-100">
                {notifications.map(noti => {
                  let parsedContent = noti.content;
                  try {
                     if (noti.content.startsWith('{')) {
                        parsedContent = JSON.parse(noti.content).message || noti.content;
                     }
                  } catch(e) { }

                  return (
                    <li 
                      key={noti.id}
                      onClick={() => handleNotificationClick(noti)}
                      className={`p-4 hover:bg-gray-50 cursor-pointer transition-colors ${!noti.is_read ? 'bg-blue-50/40' : ''}`}
                    >
                      <div className="flex gap-3">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <p className={`text-sm font-medium text-gray-900 truncate ${!noti.is_read ? 'font-semibold' : ''}`}>
                              {noti.title}
                            </p>
                            {!noti.is_read && (
                              <span className="shrink-0 inline-flex items-center rounded-full bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-700">
                                {t('notifications.new')}
                              </span>
                            )}
                          </div>
                          <p className="mt-1 text-sm text-gray-600 line-clamp-2">
                            {parsedContent}
                          </p>
                          <p className="mt-1.5 text-xs text-gray-400">
                            {new Date(noti.created_at).toLocaleString(language === 'vi' ? 'vi-VN' : 'en-US')}
                          </p>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div className="border-t border-gray-200 p-2 bg-gray-50">
            <button
              onClick={() => {
                setIsDrawerOpen(false);
                navigate('/notifications');
              }}
              className="w-full text-center py-2 text-sm font-medium text-blue-600 hover:text-blue-800 transition-colors rounded-md hover:bg-blue-50"
            >
              {t('notifications.viewAll')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
