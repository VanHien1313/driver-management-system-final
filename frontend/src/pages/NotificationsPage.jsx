import { useState, useEffect, useRef } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useI18n } from '../i18n';
import { getMyNotifications, markMyNotificationAsRead, markAllMyNotificationsAsRead } from '../api/meApi';
import { Button, LoadingState, EmptyState, ModalShell } from '../components/ui';

export default function NotificationsPage() {
  const { t, language } = useI18n();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [filter, setFilter] = useState('all'); // all, unread, read
  const [page, setPage] = useState(1);
  const limit = 20;
  
  const filterRef = useRef(filter);
  useEffect(() => { filterRef.current = filter; }, [filter]);

  useEffect(() => {
    const handleChanged = () => {
      if (filterRef.current === 'unread') {
        fetchNotifications(true);
      }
    };
    const handleSync = () => {
      fetchNotifications(true);
    };
    window.addEventListener('notifications-changed', handleChanged);
    window.addEventListener('notifications-action-sync', handleSync);
    return () => {
      window.removeEventListener('notifications-changed', handleChanged);
      window.removeEventListener('notifications-action-sync', handleSync);
    };
  }, []);
  
  const [selectedNoti, setSelectedNoti] = useState(null);

  useEffect(() => {
    fetchNotifications();
  }, [filter, page]);

  useEffect(() => {
    // If id is in URL, fetch details (or open from list if exists)
    const id = searchParams.get('id');
    if (id && notifications.length > 0) {
      const noti = notifications.find(n => n.id === Number(id));
      if (noti) {
        handleViewDetail(noti);
        // Clean URL without reloading page
        setSearchParams(new URLSearchParams());
      } else {
        // If it's not in the current page, we might want to fetch it individually
        // Since we don't have getMyNotificationDetail API, we just let it go for now.
        setSearchParams(new URLSearchParams());
      }
    }
  }, [searchParams, notifications]);

  const fetchNotifications = async (silent = false) => {
    try {
      if (!silent) setIsLoading(true);
      const params = { skip: (page - 1) * limit, limit };
      if (filter === 'unread') params.is_read = false;
      if (filter === 'read') params.is_read = true;
      
      const res = await getMyNotifications(params);
      setNotifications(res.data.data);
      setTotal(res.data.meta.total);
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
      window.dispatchEvent(new CustomEvent('notifications-action'));
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: true } : n));
    } catch (err) {
      console.error(err);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await markAllMyNotificationsAsRead();
      window.dispatchEvent(new CustomEvent('notifications-action'));
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
    } catch (err) {
      console.error(err);
    }
  };

  const handleViewDetail = async (noti) => {
    if (!noti.is_read) {
      await handleMarkAsRead(noti.id);
    }
    setSelectedNoti(noti);
  };

  const totalPages = Math.ceil(total / limit);

  return (
    <div className="p-4 sm:p-6 max-w-5xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <h1 className="text-2xl font-bold text-gray-900">{t('notifications.title')}</h1>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={filter}
            onChange={(e) => { setFilter(e.target.value); setPage(1); }}
            className="rounded-md border-gray-300 py-1.5 pl-3 pr-8 text-sm focus:border-blue-500 focus:outline-none focus:ring-blue-500"
          >
            <option value="all">{t('notifications.filters.all')}</option>
            <option value="unread">{t('notifications.filters.unread')}</option>
            <option value="read">{t('notifications.filters.read')}</option>
          </select>
          <Button variant="secondary" onClick={handleMarkAllAsRead}>
            {t('notifications.markAllAsRead')}
          </Button>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow ring-1 ring-black ring-opacity-5">
        {isLoading ? (
          <LoadingState />
        ) : notifications.length === 0 ? (
          <EmptyState message={t('notifications.empty')} />
        ) : (
          <div className="overflow-hidden">
            <ul className="divide-y divide-gray-200">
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
                    onClick={() => handleViewDetail(noti)}
                    className={`p-4 sm:p-5 hover:bg-gray-50 cursor-pointer transition-colors ${!noti.is_read ? 'bg-blue-50/30' : ''}`}
                  >
                    <div className="flex justify-between items-start gap-4">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <p className={`text-base text-gray-900 truncate ${!noti.is_read ? 'font-bold' : 'font-medium'}`}>
                            {noti.title}
                          </p>
                          {!noti.is_read && (
                            <span className="inline-flex items-center rounded-full bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-700">
                              {t('notifications.new')}
                            </span>
                          )}
                        </div>
                        <p className="text-sm text-gray-600 line-clamp-2">{parsedContent}</p>
                        <div className="mt-2 flex items-center text-xs text-gray-500 gap-4">
                          <span>{new Date(noti.created_at).toLocaleString(language === 'vi' ? 'vi-VN' : 'en-US')}</span>
                          <span>&bull;</span>
                          <span>{noti.is_read ? t('notifications.statusRead') : t('notifications.statusUnread')}</span>
                        </div>
                      </div>
                      {!noti.is_read && (
                        <button
                          onClick={(e) => handleMarkAsRead(noti.id, e)}
                          className="shrink-0 text-sm text-blue-600 hover:text-blue-800"
                        >
                          ✔
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
            {totalPages > 1 && (
              <div className="flex items-center justify-between border-t border-gray-200 px-4 py-3 sm:px-6">
                <div className="flex flex-1 justify-between sm:hidden">
                  <Button variant="secondary" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>{t('common.previous')}</Button>
                  <Button variant="secondary" onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}>{t('common.next')}</Button>
                </div>
                <div className="hidden sm:flex sm:flex-1 sm:items-center sm:justify-between">
                  <div>
                    <p className="text-sm text-gray-700">
                      Total <span className="font-medium">{total}</span> notifications
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="secondary" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>{t('common.previous')}</Button>
                    <Button variant="secondary" onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}>{t('common.next')}</Button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {selectedNoti && (
        <ModalShell
          isOpen={true}
          onClose={() => setSelectedNoti(null)}
          title={t('notifications.detailTitle')}
          size="md"
        >
          <div className="space-y-4">
            <div>
              <h4 className="text-lg font-semibold text-gray-900">{selectedNoti.title}</h4>
              <p className="text-xs text-gray-500 mt-1">
                {new Date(selectedNoti.created_at).toLocaleString(language === 'vi' ? 'vi-VN' : 'en-US')}
              </p>
            </div>
            
            <div className="bg-gray-50 rounded-lg p-4 text-sm text-gray-800 whitespace-pre-wrap">
              {(() => {
                try {
                  if (selectedNoti.content.startsWith('{')) {
                    const obj = JSON.parse(selectedNoti.content);
                    return (
                      <div className="space-y-2">
                        {Object.entries(obj).map(([key, val]) => (
                          <div key={key}>
                            <span className="font-medium capitalize">{key.replace(/_/g, ' ')}:</span> {String(val)}
                          </div>
                        ))}
                      </div>
                    );
                  }
                } catch(e) {}
                return selectedNoti.content;
              })()}
            </div>
          </div>
          <div className="mt-6 flex justify-end">
            <Button variant="secondary" onClick={() => setSelectedNoti(null)}>
              {t('common.close')}
            </Button>
          </div>
        </ModalShell>
      )}
    </div>
  );
}
