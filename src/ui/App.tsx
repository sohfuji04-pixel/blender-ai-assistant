import { useEffect, useState } from 'react';
import { Sidebar } from './components/Sidebar';
import { ChatView } from './chat/ChatView';
import { SettingsView } from './settings/SettingsView';
import { AssetView } from './asset/AssetView';
import { HistoryView } from './history/HistoryView';
import { TemplatesPanel } from './chat/TemplatesPanel';
import { AppViewModel, type AppPage } from './store/AppViewModel';

const vm = new AppViewModel();

export function App() {
  const [page, setPage] = useState<AppPage>('chat');
  const [, tick] = useState(0);

  useEffect(() => {
    void vm.init();
    return vm.subscribe(() => tick((n) => n + 1));
  }, []);

  return (
    <div className="flex h-full">
      <Sidebar page={page} onNavigate={setPage} status={vm.connection} />
      <main className="flex min-w-0 flex-1 flex-col">
        {page === 'chat' && (
          <div className="flex min-h-0 flex-1">
            <ChatView vm={vm} />
            <TemplatesPanel vm={vm} />
          </div>
        )}
        {page === 'assets' && <AssetView vm={vm} />}
        {page === 'history' && <HistoryView vm={vm} />}
        {page === 'settings' && <SettingsView vm={vm} />}
      </main>
    </div>
  );
}
